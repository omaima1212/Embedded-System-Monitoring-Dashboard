<div align="center">

<h1>Embedded System Monitoring Dashboard</h1>

<p>A multi-platform system monitoring dashboard that collects, visualizes, and stores performance metrics from <strong>Windows, Ubuntu/WSL, and an emulated ARM Embedded Linux system running in QEMU</strong>.</p>

<p>The project combines Python, Flask, SQLite, PowerShell, Buildroot, and QEMU to provide centralized monitoring through a web-based dashboard.</p>

<p>
  <a href="Embedded_System_Monitoring_Dashboard_Demo.mp4"><strong>Watch the demo</strong></a>
  &nbsp;·&nbsp;
  <a href="#9-arm-embedded-linux-setup"><strong>Build the ARM image</strong></a>
  &nbsp;·&nbsp;
  <a href="#14-screenshots"><strong>Browse screenshots</strong></a>
</p>

<img src="screenshots/overview/dashboard.png" alt="Embedded System Monitoring Dashboard overview" width="850">

</div>

---

<details>
<summary><strong>Contents</strong></summary>

- [Project Overview](#1-project-overview)
- [Main Features](#2-main-features)
- [System Architecture](#3-system-architecture)
- [Technologies Used](#4-technologies-used)
- [Repository Structure](#5-repository-structure)
- [Installation and Setup](#6-installation-and-setup)
- [Windows Monitoring Setup](#7-windows-monitoring-setup)
- [Ubuntu / WSL Backend Setup](#8-ubuntu--wsl-backend-setup)
- [ARM Embedded Linux Setup](#9-arm-embedded-linux-setup)
- [REST API Endpoints](#10-rest-api-endpoints)
- [Database Structure](#11-database-structure)
- [Monitoring Update Intervals](#12-monitoring-update-intervals)
- [Video Demo](#13-video-demo)
- [Screenshots](#14-screenshots)
- [Future Improvements](#15-future-improvements)
- [Author](#author)

</details>

---

## 1. Project Overview

The Embedded System Monitoring Dashboard provides a unified interface for monitoring three computing environments:

- **Windows Host:** Monitors CPU, RAM, disk usage, and network activity using PowerShell.
- **Ubuntu / WSL:** Collects detailed system information and process statistics using Python and psutil.
- **ARM Embedded Linux:** Monitors an emulated ARM system running a customized Buildroot Linux image in QEMU. Metrics are collected remotely through SSH.

The collected information is displayed through a web dashboard with live metrics, charts, process information, and historical data.

The application uses Flask as its backend and SQLite for storing monitoring history.

## 2. Main Features

### Windows Host Monitoring
- CPU utilization.
- RAM usage.
- Disk usage.
- Network traffic and transfer speeds.
- Automatic metric collection every 2 seconds.

### Ubuntu / WSL Monitoring
- CPU usage and frequency.
- Physical and logical CPU cores.
- Per-core CPU utilization.
- RAM and disk statistics.
- Network traffic.
- System uptime.
- Top 10 processes by CPU usage.
- Top 10 processes by memory consumption.

### ARM Embedded Linux Monitoring
- Remote monitoring through SSH.
- CPU utilization.
- RAM usage.
- Disk usage.
- Network traffic.
- System uptime.
- Hostname and architecture information.
- Running process list, including CPU and memory consumption.

### Dashboard and Historical Data
- Six dashboard sections:
  - Overview
  - Windows Host
  - Ubuntu / WSL
  - Historical Data
  - Processes
  - QEMU / ARM
- Live metric updates.
- CPU, memory, disk, and network charts.
- Historical monitoring data.
- Selectable history periods.
- CSV export for Ubuntu / WSL monitoring data.

### Database
- SQLite database.
- Separate history tables for Windows, Ubuntu / WSL, and ARM.
- Automatic database initialization.
- Timestamp-based historical queries.

## 3. System Architecture

The application follows a centralized monitoring architecture.

```mermaid
flowchart TB
    subgraph Sources["Monitoring Sources"]
        WIN["Windows Host"]
        WSL["Ubuntu / WSL"]
        ARM["ARM Embedded Linux<br/>Buildroot + QEMU"]
    end

    WIN -->|"PowerShell JSON collector"| BACKEND
    WSL -->|"Python + psutil"| BACKEND
    ARM -->|"SSH + Python agents"| BACKEND

    subgraph Application["Monitoring Application"]
        BACKEND["Flask Backend<br/>REST API"]
        DB[("SQLite Database")]
        FRONTEND["Web Dashboard<br/>HTML + CSS + JavaScript"]
        BACKEND <--> DB
        BACKEND <--> FRONTEND
    end

    FRONTEND --> USER["User"]
```

### Data Collection Workflow

1. PowerShell collects Windows host metrics and saves them as a JSON file.
2. Python and psutil collect Ubuntu / WSL system metrics.
3. The Flask backend connects to the ARM system through SSH and executes monitoring agents.
4. The backend provides monitoring data through REST API endpoints.
5. SQLite stores historical measurements.
6. The frontend displays live metrics and historical charts.

## 4. Technologies Used

| Technology | Purpose |
|---|---|
| Python 3 | Monitoring agents and backend |
| Flask | Backend web application and REST API |
| psutil | Ubuntu / WSL system monitoring |
| SQLite | Historical data storage |
| HTML5 | Dashboard structure |
| CSS3 | Dashboard styling |
| JavaScript | Dynamic updates and API communication |
| Chart.js | Monitoring charts |
| PowerShell | Windows system monitoring |
| Buildroot 2025.02.10 | ARM Embedded Linux image configuration |
| QEMU | ARM system emulation |
| SSH / Dropbear | Remote ARM monitoring |
| Linux Kernel 6.12.27 | Embedded Linux kernel |

## 5. Repository Structure

```text
Embedded-System-Monitoring-Dashboard/
│
├── backend/
│   ├── app.py
│   ├── database.py
│   ├── system_monitor.py
│   │
│   └── arm_monitor/
│       ├── arm_monitor_agent.py
│       └── arm_process_agent.py
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── windows/
│   └── monitor.ps1
│
├── embedded-linux/
│   └── configs/
│       └── qemu_arm_vexpress_defconfig
│
├── docs/
├── screenshots/
│
├── requirements.txt
├── .gitignore
└── README.md
```

## 6. Installation and Setup

### Prerequisites

- Windows 11.
- Ubuntu 24.04 through WSL2.
- Python 3.
- Git.
- QEMU system emulator.
- Buildroot 2025.02.10 for building the ARM image.
- SSH client.

### Clone the Repository

```bash
git clone https://github.com/omaima1212/Embedded-System-Monitoring-Dashboard.git

cd Embedded-System-Monitoring-Dashboard
```

### Install Python Dependencies

Create and activate a virtual environment:

```bash
python3 -m venv venv

source venv/bin/activate
```

Install the required packages:

```bash
pip install -r requirements.txt
```

Dependencies:

```text
Flask==3.1.3
psutil==7.2.2
```

## 7. Windows Monitoring Setup

The Windows monitoring collector is implemented in:

```text
windows/monitor.ps1
```

It collects:

- CPU utilization.
- RAM usage.
- Disk usage.
- Network traffic.
- Download and upload speeds.

### Step 1: Prepare the Output Directory

Open PowerShell:

```powershell
New-Item -ItemType Directory -Force "$HOME\laptop-monitor"
```

### Step 2: Run the Collector

Navigate to the repository's `windows` directory:

```powershell
cd path\to\Embedded-System-Monitoring-Dashboard\windows
```

Run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

.\monitor.ps1
```

The collector continuously updates:

```text
$HOME\laptop-monitor\windows_metrics.json
```

The Flask backend reads this JSON file to retrieve Windows monitoring data.

### Step 3: Configure the Backend File Path

Because the backend runs inside WSL, configure the Windows JSON path using its mounted Windows location.

In Ubuntu / WSL:

```bash
export WINDOWS_METRICS_FILE="/mnt/c/Users/<WindowsUser>/laptop-monitor/windows_metrics.json"
```

Replace `<WindowsUser>` with your Windows username.

## 8. Ubuntu / WSL Backend Setup

The Ubuntu / WSL monitoring implementation is located in:

```text
backend/system_monitor.py
```

It uses psutil to collect CPU, memory, disk, network, uptime, and process information.

### Start the Flask Application

From the repository root:

```bash
source venv/bin/activate

python backend/app.py
```

The application starts on:

```text
http://localhost:5000
```

Open this address in your browser to access the dashboard.

The Flask application initializes the SQLite database automatically.

### Configuration Variables

The backend supports configurable paths:

| Variable | Default |
|---|---|
| `WINDOWS_METRICS_FILE` | `~/laptop-monitor/windows_metrics.json` |
| `ARM_SSH_KEY` | `~/.ssh/laptop_monitor_arm` |

Example:

```bash
export ARM_SSH_KEY="$HOME/.ssh/laptop_monitor_arm"
```

Set these variables in the terminal before starting Flask.

## 9. ARM Embedded Linux Setup

The ARM environment is emulated using QEMU and configured with Buildroot.

**Important:** This project uses an emulated ARM platform, not a physical development board.

### ARM Configuration

| Component | Configuration |
|---|---|
| Build System | Buildroot 2025.02.10 |
| Machine | QEMU vexpress-a9 |
| Architecture | ARMv7-A |
| CPU | Cortex-A9 |
| CPU Cores | 1 |
| RAM | 256 MB |
| Linux Kernel | 6.12.27 |
| Device Tree | vexpress-v2p-ca9 |
| Root Filesystem | EXT2 |
| Root Filesystem Size | 128 MB |
| Network Interface | lan9118 |
| Network Configuration | DHCP |
| SSH Server | Dropbear |
| Python | Python 3 |

```mermaid
flowchart LR
    CONFIG["Buildroot config"] --> BUILD["Build image with make"]
    BUILD --> OUTPUT["Kernel + DTB + root filesystem"]
    OUTPUT --> QEMU["Boot with QEMU"]
    QEMU --> SSH["Connect over SSH"]
    SSH --> AGENTS["Deploy monitoring agents"]
```

### Step 1: Configure Buildroot

Download and extract Buildroot 2025.02.10 from the official Buildroot project.

Copy the repository configuration into the Buildroot configuration directory:

```bash
cp embedded-linux/configs/qemu_arm_vexpress_defconfig \
   /path/to/buildroot-2025.02.10/configs/
```

Enter the Buildroot directory:

```bash
cd /path/to/buildroot-2025.02.10
```

Load the configuration:

```bash
make qemu_arm_vexpress_defconfig
```

### Step 2: Build the ARM Image

Run:

```bash
make
```

Buildroot generates the Linux kernel and root filesystem in:

```text
output/images/
```

Important generated files:

```text
output/images/zImage
output/images/vexpress-v2p-ca9.dtb
output/images/rootfs.ext2
```

### Step 3: Launch QEMU

Run QEMU from the Buildroot directory:

```bash
qemu-system-arm \
 -M vexpress-a9 \
 -smp 1 \
 -m 256 \
 -kernel output/images/zImage \
 -dtb output/images/vexpress-v2p-ca9.dtb \
 -drive file=output/images/rootfs.ext2,if=sd,format=raw \
 -append "console=ttyAMA0,115200 rootwait root=/dev/mmcblk0" \
 -net nic,model=lan9118 \
 -net user,hostfwd=tcp::2222-:22 \
 -nographic
```

### Buildroot and QEMU Boot

![QEMU and backend terminal activity](screenshots/setup/qemu-and-backend-terminal.png)

The command configures SSH port forwarding:

```text
Host port 2222  -->  ARM guest port 22
```

### Step 4: Connect to the ARM System

From another Ubuntu / WSL terminal:

```bash
ssh -p 2222 root@127.0.0.1
```

The ARM guest must be running, and SSH key authentication must be configured.

### Step 5: Deploy the Monitoring Agents

The ARM monitoring agents are located in:

```text
backend/arm_monitor/
```

Copy the system monitoring agent:

```bash
scp -O -i ~/.ssh/laptop_monitor_arm -P 2222 \
backend/arm_monitor/arm_monitor_agent.py \
root@127.0.0.1:/tmp/arm_monitor_agent.py
```

Copy the process monitoring agent:

```bash
scp -O -i ~/.ssh/laptop_monitor_arm -P 2222 \
backend/arm_monitor/arm_process_agent.py \
root@127.0.0.1:/tmp/arm_process_agent.py
```

The agents are executed remotely by the Flask backend through SSH.

**Note:** The agents are stored in `/tmp`, which is temporary. They must be copied again after restarting the QEMU guest.

### Step 6: Access ARM Monitoring

Once QEMU is running, SSH is accessible, and the agents have been deployed, open the dashboard:

```text
http://localhost:5000
```

Navigate to the **QEMU / ARM** section.

## 10. REST API Endpoints

The Flask backend exposes the following endpoints:

| Endpoint | Description |
|---|---|
| `/` | Dashboard homepage |
| `/api/metrics` | Ubuntu / WSL live metrics |
| `/api/windows-metrics` | Windows live metrics |
| `/api/arm-metrics` | ARM live metrics |
| `/api/arm-processes` | ARM process information |
| `/api/arm-history` | ARM historical measurements |
| `/api/history` | Ubuntu / WSL historical measurements |
| `/api/windows-history` | Windows historical measurements |
| `/api/export` | Export Ubuntu / WSL monitoring data as CSV |

Historical endpoints support selectable time ranges:

- 5 minutes
- 15 minutes
- 60 minutes
- 360 minutes
- 1440 minutes

## 11. Database Structure

The application uses SQLite.

Database location:

```text
backend/monitoring.db
```

The database is initialized automatically when the Flask application starts.

It contains three monitoring tables:

| Table | Description |
|---|---|
| `monitoring_history` | Ubuntu / WSL historical metrics |
| `windows_monitoring_history` | Windows historical metrics |
| `arm_monitoring_history` | ARM historical metrics |

Timestamp indexes are used to support historical data retrieval.

The database file is generated locally and is excluded from version control.

## 12. Monitoring Update Intervals

The frontend periodically requests updated information from the backend.

| Monitoring Component | Update Interval |
|---|---|
| Ubuntu / WSL live metrics | 2 seconds |
| Windows live metrics | 2 seconds |
| ARM live metrics | 2 seconds |
| ARM process information | 5 seconds |
| Historical charts | 10 seconds |

The Windows collector also runs continuously, collecting measurements every 2 seconds.

## 13. Video Demo

[Watch the project demo](Embedded_System_Monitoring_Dashboard_Demo.mp4)

## 14. Screenshots

### Overview

![System overview and health](screenshots/overview/system-health.png)

### Windows Host

![Windows host system health](screenshots/windows-host/system-health.png)

![Windows host resource metrics](screenshots/windows-host/resource-metrics.png)

### Ubuntu / WSL

![Ubuntu / WSL system information](screenshots/ubuntu-wsl/system-information.png)

![Ubuntu / WSL CPU and memory details](screenshots/ubuntu-wsl/cpu-memory-details.png)

![Ubuntu / WSL disk and network charts](screenshots/ubuntu-wsl/disk-network-charts.png)

### Historical Data

![Ubuntu historical monitoring summary](screenshots/historical-data/ubuntu-summary.png)

![Ubuntu historical charts](screenshots/historical-data/ubuntu-charts.png)

![Windows historical charts](screenshots/historical-data/windows-charts.png)

![ARM historical charts](screenshots/historical-data/arm-history.png)

### Process Monitoring

![Top processes](screenshots/processes/top-processes.png)

![ARM process monitoring](screenshots/processes/arm-processes.png)

### QEMU / ARM

![ARM system health](screenshots/qemu-arm/system-health.png)

![ARM performance charts](screenshots/qemu-arm/performance-charts.png)

## 15. Future Improvements

Possible future developments include:

- Support for physical ARM development boards.
- Additional monitoring metrics.
- Improved network traffic visualization.
- Configurable alert thresholds.
- Monitoring multiple remote embedded devices.
- Enhanced historical reporting and data export.

---

## Author

**Oumaima Cherieg Mednini**

GitHub: [@omaima1212](https://github.com/omaima1212)

LinkedIn: [Oumaima Cherieg Mednini](https://www.linkedin.com/in/oumaima-cherieg-mednini-79a46421b/)

