from flask import Blueprint, request, jsonify
import socket
import subprocess
import threading
import queue
import ipaddress
import platform
import time
from datetime import datetime

netguard_bp = Blueprint('netguard', __name__)

# Configuration globale
DEFAULT_SUBNET = '192.168.1.0/24'
NUMBER_OF_THREADS = 50
PING_TIMEOUT = 0.5
SOCKET_TIMEOUT = 0.5

def get_ping_command():
    """Détermine la commande ping appropriée selon l'OS"""
    if platform.system().lower() == "windows":
        return ['-n', '1'], subprocess.CREATE_NO_WINDOW
    else:
        return ['-c', '1'], 0

def ping_host(ip):
    """Ping une seule adresse IP"""
    param, creation_flag = get_ping_command()
    command = ['ping'] + param + [str(ip)]
    
    try:
        subprocess_args = {
            "timeout": PING_TIMEOUT,
            "check": True,
            "capture_output": True
        }
        
        if platform.system().lower() == "windows":
            subprocess_args['creationflags'] = creation_flag
            
        subprocess.run(command, **subprocess_args)
        return True
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
        return False

def discover_hosts_worker(ip_queue, active_hosts):
    """Worker thread pour la découverte d'hôtes"""
    while not ip_queue.empty():
        try:
            ip = ip_queue.get_nowait()
            if ping_host(ip):
                active_hosts.append(str(ip))
            ip_queue.task_done()
        except queue.Empty:
            break

def discover_hosts(subnet=DEFAULT_SUBNET):
    """Découvre tous les hôtes actifs sur un sous-réseau"""
    try:
        network = ipaddress.ip_network(subnet)
    except ValueError:
        return []
    
    ip_queue = queue.Queue()
    active_hosts = []
    
    # Remplir la queue avec toutes les IPs
    for ip in network.hosts():
        ip_queue.put(ip)
    
    # Créer et lancer les threads
    threads = []
    for _ in range(NUMBER_OF_THREADS):
        thread = threading.Thread(target=discover_hosts_worker, args=(ip_queue, active_hosts))
        thread.daemon = True
        thread.start()
        threads.append(thread)
    
    # Attendre que tous les threads se terminent
    for thread in threads:
        thread.join()
    
    return sorted(active_hosts, key=lambda x: ipaddress.ip_address(x))

def scan_single_port(ip, port):
    """Scanne un seul port sur une IP"""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(SOCKET_TIMEOUT)
        result = s.connect_ex((ip, port))
        s.close()
        return result == 0
    except Exception:
        return False

def grab_banner(ip, port):
    """Récupère la bannière d'un service"""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(2)
        s.connect((ip, port))
        banner = s.recv(1024)
        s.close()
        
        if banner:
            return banner.decode('utf-8', errors='ignore').strip()
        return "Aucune bannière"
    except socket.timeout:
        return "Timeout"
    except Exception:
        return "Erreur de connexion"

def port_scan_worker(port_queue, ip, results):
    """Worker thread pour le scan de ports"""
    while not port_queue.empty():
        try:
            port = port_queue.get_nowait()
            if scan_single_port(ip, port):
                # Obtenir le nom du service
                try:
                    service_name = socket.getservbyport(port, 'tcp')
                except OSError:
                    service_name = "Inconnu"
                
                # Obtenir la bannière
                banner = grab_banner(ip, port)
                
                results.append({
                    'port': port,
                    'service': service_name,
                    'banner': banner
                })
            port_queue.task_done()
        except queue.Empty:
            break

def scan_ports(ip, port_range=(1, 1025)):
    """Scanne les ports d'une IP donnée"""
    port_queue = queue.Queue()
    results = []
    
    # Remplir la queue avec les ports à scanner
    for port in range(port_range[0], port_range[1]):
        port_queue.put(port)
    
    # Créer et lancer les threads
    threads = []
    for _ in range(NUMBER_OF_THREADS):
        thread = threading.Thread(target=port_scan_worker, args=(port_queue, ip, results))
        thread.daemon = True
        thread.start()
        threads.append(thread)
    
    # Attendre que tous les threads se terminent
    for thread in threads:
        thread.join()
    
    # Trier les résultats par numéro de port
    return sorted(results, key=lambda x: x['port'])

@netguard_bp.route('/discover', methods=['GET'])
def api_discover_hosts():
    """API endpoint pour découvrir les hôtes actifs"""
    subnet = request.args.get('subnet', DEFAULT_SUBNET)
    
    start_time = time.time()
    hosts = discover_hosts(subnet)
    end_time = time.time()
    
    return jsonify({
        'success': True,
        'subnet': subnet,
        'hosts': hosts,
        'count': len(hosts),
        'scan_time': round(end_time - start_time, 2),
        'timestamp': datetime.now().isoformat()
    })

@netguard_bp.route('/scan/<ip>', methods=['GET'])
def api_scan_ports(ip):
    """API endpoint pour scanner les ports d'une IP"""
    try:
        # Valider l'adresse IP
        ipaddress.ip_address(ip)
    except ValueError:
        return jsonify({
            'success': False,
            'error': 'Adresse IP invalide'
        }), 400
    
    # Obtenir la plage de ports (par défaut 1-1024)
    start_port = int(request.args.get('start_port', 1))
    end_port = int(request.args.get('end_port', 1025))
    
    start_time = time.time()
    results = scan_ports(ip, (start_port, end_port))
    end_time = time.time()
    
    return jsonify({
        'success': True,
        'target': ip,
        'port_range': f"{start_port}-{end_port-1}",
        'open_ports': results,
        'count': len(results),
        'scan_time': round(end_time - start_time, 2),
        'timestamp': datetime.now().isoformat()
    })

@netguard_bp.route('/banner/<ip>/<int:port>', methods=['GET'])
def api_grab_banner(ip, port):
    """API endpoint pour récupérer la bannière d'un service spécifique"""
    try:
        # Valider l'adresse IP
        ipaddress.ip_address(ip)
    except ValueError:
        return jsonify({
            'success': False,
            'error': 'Adresse IP invalide'
        }), 400
    
    banner = grab_banner(ip, port)
    
    return jsonify({
        'success': True,
        'target': ip,
        'port': port,
        'banner': banner,
        'timestamp': datetime.now().isoformat()
    })

@netguard_bp.route('/quick-scan', methods=['POST'])
def api_quick_scan():
    """API endpoint pour un scan rapide (découverte + scan des ports communs)"""
    data = request.get_json()
    subnet = data.get('subnet', DEFAULT_SUBNET)
    
    # Ports communs à scanner
    common_ports = [21, 22, 23, 25, 53, 80, 110, 135, 139, 143, 443, 445, 993, 995, 3389, 5432, 8080]
    
    start_time = time.time()
    
    # Découverte des hôtes
    hosts = discover_hosts(subnet)
    
    # Scan rapide des ports communs pour chaque hôte
    results = []
    for host in hosts:
        host_results = []
        for port in common_ports:
            if scan_single_port(host, port):
                try:
                    service_name = socket.getservbyport(port, 'tcp')
                except OSError:
                    service_name = "Inconnu"
                
                host_results.append({
                    'port': port,
                    'service': service_name
                })
        
        if host_results:  # Seulement inclure les hôtes avec des ports ouverts
            results.append({
                'ip': host,
                'open_ports': host_results
            })
    
    end_time = time.time()
    
    return jsonify({
        'success': True,
        'subnet': subnet,
        'results': results,
        'total_hosts': len(hosts),
        'hosts_with_open_ports': len(results),
        'scan_time': round(end_time - start_time, 2),
        'timestamp': datetime.now().isoformat()
    })

