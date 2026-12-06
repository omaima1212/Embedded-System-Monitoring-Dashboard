const MAX_POINTS = 20;

const labels = [];
const cpuHistory = [];
const memoryHistory = [];
const diskHistory = [];
const uploadHistory = [];
const downloadHistory = [];

let previousNetwork = null;
let previousTime = null;


// Create a reusable chart
function createChart(canvasId, label, data, color) {
    return new Chart(document.getElementById(canvasId), {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: label,
                data: data,
                borderColor: color,
                backgroundColor: color + "22",
                borderWidth: 2,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}


// Initialize charts
const cpuChart = createChart("cpu-chart", "CPU (%)", cpuHistory, "#38bdf8");
const memoryChart = createChart("memory-chart", "Memory (%)", memoryHistory, "#a78bfa");
const diskChart = createChart("disk-chart", "Disk (%)", diskHistory, "#34d399");
const networkChart = new Chart(document.getElementById("network-chart"), {
    type: "line",
    data: {
        labels: labels,
        datasets: [
            {
                label: "Download (Mbps)",
                data: downloadHistory,
                borderColor: "#38bdf8",
                backgroundColor: "#38bdf822",
                borderWidth: 2,
                fill: false,
                tension: 0.3
            },
            {
                label: "Upload (Mbps)",
                data: uploadHistory,
                borderColor: "#a78bfa",
                backgroundColor: "#a78bfa",
                borderWidth: 3,
                borderDash: [6, 4],
                pointRadius: 4,
                pointStyle: "rectRot",
                pointBackgroundColor: "#a78bfa",
                pointBorderColor: "#a78bfa",
                pointHoverRadius: 7,
                fill: false,
                tension: 0.3
            }
        ]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
            y: {
                beginAtZero: true,
                title: {
                    display: true,
                    text: "Mbps"
                }
            }
        }
    }
});


// =========================================
// QEMU / ARM LIVE CHARTS
// =========================================

const armLiveLabels = [];
const armCpuHistory = [];
const armMemoryHistory = [];
const armDiskHistory = [];
const armDownloadHistory = [];
const armUploadHistory = [];

function createArmLiveChart(canvasId, label, data, color) {
    return new Chart(document.getElementById(canvasId), {
        type: "line",
        data: {
            labels: armLiveLabels,
            datasets: [{
                label: label,
                data: data,
                borderColor: color,
                backgroundColor: color + "22",
                borderWidth: 2,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                x: {
                    ticks: {
                        autoSkip: true,
                        maxTicksLimit: 8
                    }
                },
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

const armCpuChart = createArmLiveChart(
    "arm-cpu-chart", "ARM CPU (%)", armCpuHistory, "#38bdf8"
);

const armMemoryChart = createArmLiveChart(
    "arm-memory-chart", "ARM Memory (%)", armMemoryHistory, "#a78bfa"
);

const armDiskChart = createArmLiveChart(
    "arm-disk-chart", "ARM Disk (%)", armDiskHistory, "#34d399"
);

const armNetworkChart = new Chart(
    document.getElementById("arm-network-chart"),
    {
        type: "line",
        data: {
            labels: armLiveLabels,
            datasets: [
                {
                    label: "Download (Mbps)",
                    data: armDownloadHistory,
                    borderColor: "#38bdf8",
                    backgroundColor: "#38bdf822",
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                },
                {
                    label: "Upload (Mbps)",
                    data: armUploadHistory,
                    borderColor: "#a78bfa",
                    backgroundColor: "#a78bfa22",
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                x: {
                    ticks: {
                        autoSkip: true,
                        maxTicksLimit: 8
                    }
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Mbps"
                    }
                }
            }
        }
    }
);


// Format uptime
function formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    return `${days}d ${hours}h ${minutes}m`;
}


// Add data while keeping a limited history
function addData(value, array) {
    array.push(value);

    if (array.length > MAX_POINTS) {
        array.shift();
    }
}


// Update all charts
function updateCharts() {
    [cpuChart, memoryChart, diskChart, networkChart].forEach(chart => {
        chart.update("none");
    });
}


// Update live connection badges
function setConnectionStatus(elementId, connected) {
    const badge = document.getElementById(elementId);
    const text = document.getElementById(`${elementId}-text`);

    if (!badge || !text) return;

    badge.classList.toggle("connected", connected);
    badge.classList.toggle("disconnected", !connected);
    text.textContent = connected ? "Connected" : "Disconnected";
}


// Fetch metrics from Flask
async function updateDashboard() {
    try {
        const response = await fetch("/api/metrics");

        if (!response.ok) {
            throw new Error("API request failed");
        }

        const data = await response.json();

        // Update Process Monitoring Tables
        function renderProcesses(processes, tableId) {
            const table = document.getElementById(tableId);

            if (!processes || processes.length === 0) {
                table.innerHTML =
                    '<tr><td colspan="4">No process information available</td></tr>';
                return;
            }

            table.innerHTML = processes.map(process => `
                <tr>
                    <td>${process.pid}</td>
                    <td>${process.name}</td>
                    <td>${process.cpu_percent.toFixed(2)}%</td>
                    <td>${process.memory_mb.toFixed(2)}</td>
                </tr>
            `).join("");
        }

        renderProcesses(data.processes.top_cpu, "top-cpu-processes");
        renderProcesses(data.processes.top_memory, "top-memory-processes");


        // Update Live Monitoring Status
        document.getElementById("monitoring-indicator").textContent =
            "🟢 Monitoring Active";

        document.getElementById("api-status").textContent =
            "Connected";
        setConnectionStatus("ubuntu-connection", true);

        document.getElementById("monitoring-last-update").textContent =
            new Date().toLocaleTimeString();


        const now = new Date(data.timestamp);

        // Update System Health Cards
        const healthMetrics = [
            { name: "CPU", value: data.cpu.usage_percent, warning: 80, critical: 95 },
            { name: "RAM", value: data.memory.usage_percent, warning: 80, critical: 95 },
            { name: "Disk", value: data.disk.usage_percent, warning: 80, critical: 90 }
        ];

        // Calculate overall system health
        const overallHealth = document.getElementById("overall-health");
        const overallIcon = document.getElementById("overall-health-icon");
        const overallText = document.getElementById("overall-health-text");

        const hasCritical = healthMetrics.some(
            metric => Number(metric.value) >= metric.critical
        );

        const hasWarning = healthMetrics.some(
            metric => Number(metric.value) >= metric.warning
        );

        overallHealth.classList.remove("healthy", "warning", "critical");

        if (hasCritical) {
            overallHealth.classList.add("critical");
            overallIcon.textContent = "!";
            overallText.textContent = "System Critical";
        } else if (hasWarning) {
            overallHealth.classList.add("warning");
            overallIcon.textContent = "!";
            overallText.textContent = "System Warning";
        } else {
            overallHealth.classList.add("healthy");
            overallIcon.textContent = "✓";
            overallText.textContent = "System Healthy";
        }

        document.getElementById("system-alerts").innerHTML =
            healthMetrics.map(metric => {
                const value = Math.max(0, Math.min(100, Number(metric.value) || 0));

                let status = "Healthy";
                let statusClass = "healthy";
                let icon = "✓";

                if (value >= metric.critical) {
                    status = "Critical";
                    statusClass = "critical";
                    icon = "!";
                } else if (value >= metric.warning) {
                    status = "Warning";
                    statusClass = "warning";
                    icon = "!";
                }

                return `
                    <div class="health-card ${statusClass}">
                        <div class="health-card-header">
                            <h3>${metric.name}</h3>
                            <span class="health-status">${icon} ${status}</span>
                        </div>

                        <div class="health-percentage">
                            ${value.toFixed(1)}<span>%</span>
                        </div>

                        <div class="health-progress">
                            <div class="health-progress-fill"
                                 style="width: ${value}%"></div>
                        </div>

                        <p>Resource utilization</p>
                    </div>
                `;
            }).join("");

        // Update metric values
        document.getElementById("cpu-value").textContent =
            data.cpu.usage_percent + "%";
	// Update CPU details
	document.getElementById("physical-cores").textContent =
    	    data.cpu.physical_cores;

	document.getElementById("logical-cores").textContent =
            data.cpu.logical_cores;

	document.getElementById("cpu-frequency").textContent =
	    data.cpu.frequency_mhz
	        ? data.cpu.frequency_mhz.toFixed(0) + " MHz"
        	: "Unavailable";

	// Update individual CPU core usage
	 const coreContainer = document.getElementById("per-core-container");

	coreContainer.innerHTML = data.cpu.per_core_usage.map((usage, index) => `
	    <div class="core-item">
	        <div class="core-label">
	            <span>Core ${index + 1}</span>
	            <strong>${usage.toFixed(1)}%</strong>
	        </div>

        	<div class="core-progress">
       	     <div class="core-progress-fill"
        	         style="width: ${usage}%"></div>
        	</div>
    	</div>
	`).join("");

        document.getElementById("memory-value").textContent =
            data.memory.usage_percent + "%";

        document.getElementById("memory-total").textContent =
            data.memory.total_gb + " GB";

        document.getElementById("memory-used").textContent =
            data.memory.used_gb + " GB";

        document.getElementById("memory-available").textContent =
            data.memory.available_gb + " GB";

        document.getElementById("disk-value").textContent =
            data.disk.usage_percent + "%";

        document.getElementById("disk-total").textContent =
            data.disk.total_gb + " GB";

        document.getElementById("disk-used").textContent =
            data.disk.used_gb + " GB";

        document.getElementById("disk-free").textContent =
            data.disk.free_gb + " GB";

        document.getElementById("uptime-value").textContent =
            formatUptime(data.uptime_seconds);

        // Update system information
        document.getElementById("system-info").innerHTML = `
            Operating System: ${data.system.operating_system}<br>
            Platform: ${data.system.platform}<br>
            Architecture: ${data.system.architecture}<br>
            Logical CPU Cores: ${data.cpu.logical_cores}
        `;

        // Update network rates
        let uploadMbps = 0;
        let downloadMbps = 0;

        const currentNetwork = data.network;
        const currentTime = Date.now();

        if (previousNetwork !== null) {
            const elapsed = (currentTime - previousTime) / 1000;

            uploadMbps =
                ((currentNetwork.bytes_sent - previousNetwork.bytes_sent) * 8)
                / elapsed / 1000000;

            downloadMbps =
                ((currentNetwork.bytes_received - previousNetwork.bytes_received) * 8)
                / elapsed / 1000000;
        }

        previousNetwork = currentNetwork;
        previousTime = currentTime;

        document.getElementById("network-value").textContent =
            `↓ ${downloadMbps.toFixed(2)} Mbps | ↑ ${uploadMbps.toFixed(2)} Mbps`;

        // Real-time network speed alerts
        const networkAlert = document.getElementById("network-alert");
        const totalSpeed = downloadMbps + uploadMbps;

        if (totalSpeed >= 10) {
            networkAlert.textContent = "HIGH NETWORK ACTIVITY";
            networkAlert.className = "network-alert-critical";
        } else if (totalSpeed >= 1) {
            networkAlert.textContent = "MODERATE NETWORK ACTIVITY";
            networkAlert.className = "network-alert-warning";
        } else {
            networkAlert.textContent = "NORMAL NETWORK ACTIVITY";
            networkAlert.className = "network-alert-normal";
        }


        // Update chart history
        labels.push(now.toLocaleTimeString());

        addData(data.cpu.usage_percent, cpuHistory);
        addData(data.memory.usage_percent, memoryHistory);
        addData(data.disk.usage_percent, diskHistory);
        addData(downloadMbps, downloadHistory);
        addData(uploadMbps, uploadHistory);

        if (labels.length > MAX_POINTS) {
            labels.shift();
        }

        updateCharts();

        document.getElementById("last-update").textContent =
            "Last update: " + now.toLocaleTimeString();

    } catch (error) {
        // Update Live Monitoring Status on API failure
        document.getElementById("monitoring-indicator").textContent =
            "🔴 Monitoring Interrupted";

        document.getElementById("api-status").textContent =
            "Disconnected";
        setConnectionStatus("ubuntu-connection", false);

        console.error("Dashboard update error:", error);

        document.getElementById("last-update").textContent =
            "Connection error: Unable to retrieve system metrics.";
    }
}



// =================================
// HISTORICAL MONITORING
// =================================

function createHistoryChart(canvasId, label, color) {
    return new Chart(document.getElementById(canvasId), {
        type: "line",
        data: {
            labels: [],
            datasets: [{
                label: label,
                data: [],
                borderColor: color,
                backgroundColor: color + "22",
                borderWidth: 2,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                x: {
                    ticks: {
                        autoSkip: true,
                        maxTicksLimit: 8,
                        maxRotation: 0
                    }
                },
                y: { beginAtZero: true }
            }
        }
    });
}

const historyCpuChart = createHistoryChart(
    "history-cpu-chart", "CPU (%)", "#38bdf8"
);

const historyMemoryChart = createHistoryChart(
    "history-memory-chart", "Memory (%)", "#a78bfa"
);

const historyDiskChart = createHistoryChart(
    "history-disk-chart", "Disk (%)", "#34d399"
);

const historyNetworkChart = new Chart(
    document.getElementById("history-network-chart"),
    {
        type: "line",
        data: {
            labels: [],
            datasets: [
                {
                    label: "Download (Mbps)",
                    data: [],
                    borderColor: "#38bdf8",
                    backgroundColor: "#38bdf822",
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                },
                {
                    label: "Upload (Mbps)",
                    data: [],
                    borderColor: "#a78bfa",
                    backgroundColor: "#a78bfa22",
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                x: {
                    ticks: {
                        autoSkip: true,
                        maxTicksLimit: 8,
                        maxRotation: 0
                    }
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Mbps"
                    }
                }
            }
        }
    }
);

const windowsHistoryCpuChart = createHistoryChart(
    "windows-history-cpu-chart", "Windows CPU (%)", "#38bdf8"
);

const windowsHistoryMemoryChart = createHistoryChart(
    "windows-history-memory-chart", "Windows RAM (%)", "#a78bfa"
);

const windowsHistoryDiskChart = createHistoryChart(
    "windows-history-disk-chart", "Windows Disk (%)", "#34d399"
);

const windowsHistoryNetworkChart = new Chart(
    document.getElementById("windows-history-network-chart"),
    {
        type: "line",
        data: {
            labels: [],
            datasets: [
                {
                    label: "Download (Mbps)",
                    data: [],
                    borderColor: "#38bdf8",
                    backgroundColor: "#38bdf822",
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                },
                {
                    label: "Upload (Mbps)",
                    data: [],
                    borderColor: "#a78bfa",
                    backgroundColor: "#a78bfa22",
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                x: {
                    ticks: {
                        autoSkip: true,
                        maxTicksLimit: 8,
                        maxRotation: 0
                    }
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Mbps"
                    }
                }
            }
        }
    }
);


// =========================================
// QEMU / ARM HISTORICAL CHARTS
// =========================================

const armHistoryCpuChart = createHistoryChart(
    "arm-history-cpu-chart", "ARM CPU (%)", "#38bdf8"
);

const armHistoryMemoryChart = createHistoryChart(
    "arm-history-memory-chart", "ARM Memory (%)", "#a78bfa"
);

const armHistoryDiskChart = createHistoryChart(
    "arm-history-disk-chart", "ARM Disk (%)", "#34d399"
);

const armHistoryNetworkChart = new Chart(
    document.getElementById("arm-history-network-chart"),
    {
        type: "line",
        data: {
            labels: [],
            datasets: [
                {
                    label: "ARM Download (Mbps)",
                    data: [],
                    borderColor: "#38bdf8",
                    backgroundColor: "#38bdf822",
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                },
                {
                    label: "ARM Upload (Mbps)",
                    data: [],
                    borderColor: "#a78bfa",
                    backgroundColor: "#a78bfa22",
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                x: {
                    ticks: {
                        autoSkip: true,
                        maxTicksLimit: 8,
                        maxRotation: 0
                    }
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Mbps"
                    }
                }
            }
        }
    }
);


async function loadWindowsHistoricalData() {
    const selectedRange =
        document.getElementById("windows-history-range").value;

    const status =
        document.getElementById("windows-history-status");

    status.textContent = "Loading Windows historical data...";

    try {
        const response = await fetch(
            `/api/windows-history?minutes=${selectedRange}`
        );

        if (!response.ok) {
            throw new Error("Unable to retrieve Windows historical data.");
        }

        const history = await response.json();

        const charts = [
            windowsHistoryCpuChart,
            windowsHistoryMemoryChart,
            windowsHistoryDiskChart,
            windowsHistoryNetworkChart
        ];

        if (history.length === 0) {
            charts.forEach(chart => {
                chart.data.labels = [];
                chart.data.datasets.forEach(dataset => {
                    dataset.data = [];
                });
                chart.update();
            });

            status.textContent =
                "No Windows historical measurements available for this period.";
            return;
        }

        const labels = history.map(item => {
            const date = new Date(item.timestamp);
            const range = Number(selectedRange);

            if (range <= 60) {
                return date.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit"
                });
            }

            if (range <= 360) {
                return date.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                });
            }

            return date.toLocaleString([], {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            });
        });

        windowsHistoryCpuChart.data.labels = labels;
        windowsHistoryCpuChart.data.datasets[0].data =
            history.map(item => item.cpu_usage);
        windowsHistoryCpuChart.update();

        windowsHistoryMemoryChart.data.labels = labels;
        windowsHistoryMemoryChart.data.datasets[0].data =
            history.map(item => item.memory_usage);
        windowsHistoryMemoryChart.update();

        windowsHistoryDiskChart.data.labels = labels;
        windowsHistoryDiskChart.data.datasets[0].data =
            history.map(item => item.disk_usage);
        windowsHistoryDiskChart.update();

        windowsHistoryNetworkChart.data.labels = labels;
        windowsHistoryNetworkChart.data.datasets[0].data =
            history.map(item => item.download_mbps);
        windowsHistoryNetworkChart.data.datasets[1].data =
            history.map(item => item.upload_mbps);
        windowsHistoryNetworkChart.update();

        status.textContent =
            `Displaying ${history.length} Windows measurements from the last ${selectedRange} minutes.`;

    } catch (error) {
        console.error("Windows historical monitoring error:", error);
        status.textContent =
            "Unable to load Windows historical measurements.";
    }
}


// =========================================
// QEMU / ARM HISTORICAL DATA LOADER
// =========================================

async function loadArmHistoricalData() {
    const selectedRange =
        document.getElementById("arm-history-range").value;

    const status =
        document.getElementById("arm-history-status");

    status.textContent = "Loading ARM historical data...";

    try {
        const response = await fetch(
            `/api/arm-history?minutes=${selectedRange}`
        );

        if (!response.ok) {
            throw new Error("Unable to retrieve ARM historical data.");
        }

        const history = await response.json();

        const charts = [
            armHistoryCpuChart,
            armHistoryMemoryChart,
            armHistoryDiskChart,
            armHistoryNetworkChart
        ];

        if (history.length === 0) {
            charts.forEach(chart => {
                chart.data.labels = [];
                chart.data.datasets.forEach(dataset => {
                    dataset.data = [];
                });
                chart.update();
            });

            status.textContent =
                "No ARM historical measurements available for this period.";
            return;
        }

        const labels = history.map(item => {
            const date = new Date(item.timestamp);
            const range = Number(selectedRange);

            if (range <= 60) {
                return date.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit"
                });
            }

            if (range <= 360) {
                return date.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                });
            }

            return date.toLocaleString([], {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            });
        });

        armHistoryCpuChart.data.labels = labels;
        armHistoryCpuChart.data.datasets[0].data =
            history.map(item => item.cpu_usage);
        armHistoryCpuChart.update();

        armHistoryMemoryChart.data.labels = labels;
        armHistoryMemoryChart.data.datasets[0].data =
            history.map(item => item.memory_usage);
        armHistoryMemoryChart.update();

        armHistoryDiskChart.data.labels = labels;
        armHistoryDiskChart.data.datasets[0].data =
            history.map(item => item.disk_usage);
        armHistoryDiskChart.update();

        // Calculate network speeds from cumulative byte counters.
        const downloadRates = [];
        const uploadRates = [];

        history.forEach((item, index) => {
            if (index === 0) {
                downloadRates.push(0);
                uploadRates.push(0);
                return;
            }

            const previous = history[index - 1];

            const currentTime =
                new Date(item.timestamp).getTime();

            const previousTime =
                new Date(previous.timestamp).getTime();

            const elapsedSeconds =
                (currentTime - previousTime) / 1000;

            if (elapsedSeconds <= 0) {
                downloadRates.push(0);
                uploadRates.push(0);
                return;
            }

            const receivedBytes =
                item.bytes_received - previous.bytes_received;

            const sentBytes =
                item.bytes_sent - previous.bytes_sent;

            downloadRates.push(
                receivedBytes >= 0
                    ? (receivedBytes * 8) / elapsedSeconds / 1000000
                    : 0
            );

            uploadRates.push(
                sentBytes >= 0
                    ? (sentBytes * 8) / elapsedSeconds / 1000000
                    : 0
            );
        });

        armHistoryNetworkChart.data.labels = labels;
        armHistoryNetworkChart.data.datasets[0].data = downloadRates;
        armHistoryNetworkChart.data.datasets[1].data = uploadRates;
        armHistoryNetworkChart.update();

        status.textContent =
            `Displaying ${history.length} ARM measurements from the last ${selectedRange} minutes.`;

    } catch (error) {
        console.error("ARM historical monitoring error:", error);

        status.textContent =
            "Unable to load ARM historical measurements.";
    }
}

async function loadHistoricalData() {
    const selectedRange =
        document.getElementById("history-range").value;

    const status =
        document.getElementById("history-status");

    status.textContent = "Loading historical data...";

    try {
        const response = await fetch(
            `/api/history?minutes=${selectedRange}`
        );

        if (!response.ok) {
            throw new Error("Unable to retrieve historical data.");
        }

        const history = await response.json();

        if (history.length === 0) {
            status.textContent =
                "No historical measurements available for this period.";

            document.getElementById("avg-cpu").textContent = "--%";
            document.getElementById("max-cpu").textContent = "--%";
            document.getElementById("avg-memory").textContent = "--%";
            document.getElementById("max-memory").textContent = "--%";
            document.getElementById("avg-disk").textContent = "--%";
            document.getElementById("max-disk").textContent = "--%";
            document.getElementById("avg-download").textContent = "-- Mbps";
            document.getElementById("max-download").textContent = "-- Mbps";
            document.getElementById("avg-upload").textContent = "-- Mbps";
            document.getElementById("max-upload").textContent = "-- Mbps";
            document.getElementById("total-download").textContent = "-- MB";
            document.getElementById("total-upload").textContent = "-- MB";
            document.getElementById("network-status").textContent = "--";
            document.getElementById("network-status").closest(".card").classList.remove(
                "status-normal", "status-warning", "status-critical"
            );
            document.getElementById("history-count").textContent = "0";

            document.querySelectorAll(".history-stats-grid .card").forEach(card => {
                card.classList.remove(
                    "status-normal",
                    "status-warning",
                    "status-critical"
                );
            });

            [
                historyCpuChart,
                historyMemoryChart,
                historyDiskChart,
                historyNetworkChart
            ].forEach(chart => {
                chart.data.labels = [];
                chart.data.datasets.forEach(dataset => {
                    dataset.data = [];
                });
                chart.update();
            });

            return;
        }

        // Calculate historical summary statistics
        const cpuValues = history.map(item => Number(item.cpu_usage));
        const memoryValues = history.map(item => Number(item.memory_usage));
        const diskValues = history.map(item => Number(item.disk_usage));

        const average = values =>
            values.reduce((sum, value) => sum + value, 0) / values.length;

        document.getElementById("avg-cpu").textContent =
            average(cpuValues).toFixed(1) + "%";

        document.getElementById("max-cpu").textContent =
            Math.max(...cpuValues).toFixed(1) + "%";

        document.getElementById("avg-memory").textContent =
            average(memoryValues).toFixed(1) + "%";

        document.getElementById("max-memory").textContent =
            Math.max(...memoryValues).toFixed(1) + "%";

        document.getElementById("avg-disk").textContent =
            average(diskValues).toFixed(1) + "%";

        document.getElementById("max-disk").textContent =
            Math.max(...diskValues).toFixed(1) + "%";

        document.getElementById("history-count").textContent =
            history.length;

        // Apply resource usage status colors
        function setUsageStatus(elementId, value, warning, critical) {
            const card = document.getElementById(elementId).closest(".card");

            card.classList.remove(
                "status-normal",
                "status-warning",
                "status-critical"
            );

            if (value >= critical) {
                card.classList.add("status-critical");
            } else if (value >= warning) {
                card.classList.add("status-warning");
            } else {
                card.classList.add("status-normal");
            }
        }

        setUsageStatus("avg-cpu", average(cpuValues), 60, 85);
        setUsageStatus("max-cpu", Math.max(...cpuValues), 60, 85);

        setUsageStatus("avg-memory", average(memoryValues), 60, 85);
        setUsageStatus("max-memory", Math.max(...memoryValues), 60, 85);

        setUsageStatus("avg-disk", average(diskValues), 70, 90);
        setUsageStatus("max-disk", Math.max(...diskValues), 70, 90);


        const labels = history.map(item => {
            const date = new Date(item.timestamp);
            const range = Number(selectedRange);

            if (range <= 60) {
                return date.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit"
                });
            }

            if (range <= 360) {
                return date.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                });
            }

            return date.toLocaleString([], {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            });
        });

        const cpuData = history.map(item => item.cpu_usage);
        const memoryData = history.map(item => item.memory_usage);
        const diskData = history.map(item => item.disk_usage);

        const downloadData = [];
        const uploadData = [];

        for (let i = 0; i < history.length; i++) {
            if (i === 0) {
                downloadData.push(0);
                uploadData.push(0);
                continue;
            }

            const previous = history[i - 1];
            const current = history[i];

            const elapsed = (
                new Date(current.timestamp) -
                new Date(previous.timestamp)
            ) / 1000;

            if (
                elapsed <= 0 ||
                current.bytes_sent < previous.bytes_sent ||
                current.bytes_received < previous.bytes_received
            ) {
                downloadData.push(0);
                uploadData.push(0);
                continue;
            }

            downloadData.push(
                ((current.bytes_received - previous.bytes_received) * 8)
                / elapsed / 1000000
            );

            uploadData.push(
                ((current.bytes_sent - previous.bytes_sent) * 8)
                / elapsed / 1000000
            );
        }

        historyCpuChart.data.labels = labels;
        historyCpuChart.data.datasets[0].data = cpuData;
        historyCpuChart.update();

        historyMemoryChart.data.labels = labels;
        historyMemoryChart.data.datasets[0].data = memoryData;
        historyMemoryChart.update();

        historyDiskChart.data.labels = labels;
        historyDiskChart.data.datasets[0].data = diskData;
        historyDiskChart.update();

        // Calculate historical network statistics
        document.getElementById("avg-download").textContent =
            average(downloadData).toFixed(3) + " Mbps";

        document.getElementById("max-download").textContent =
            Math.max(...downloadData).toFixed(3) + " Mbps";

        document.getElementById("avg-upload").textContent =
            average(uploadData).toFixed(3) + " Mbps";

        document.getElementById("max-upload").textContent =
            Math.max(...uploadData).toFixed(3) + " Mbps";

        // Calculate total network traffic in the selected period
        const totalDownloaded = Math.max(
            0,
            Number(history[history.length - 1].bytes_received) -
            Number(history[0].bytes_received)
        );

        const totalUploaded = Math.max(
            0,
            Number(history[history.length - 1].bytes_sent) -
            Number(history[0].bytes_sent)
        );

        document.getElementById("total-download").textContent =
            (totalDownloaded / 1000000).toFixed(2) + " MB";

        document.getElementById("total-upload").textContent =
            (totalUploaded / 1000000).toFixed(2) + " MB";

        // Detect network activity using the latest measured speeds
        const latestNetworkSpeed =
            downloadData[downloadData.length - 1] +
            uploadData[uploadData.length - 1];

        const networkStatus = document.getElementById("network-status");
        const networkCard = networkStatus.closest(".card");

        networkCard.classList.remove(
            "status-normal", "status-warning", "status-critical"
        );

        if (latestNetworkSpeed >= 10) {
            networkStatus.textContent = "High";
            networkCard.classList.add("status-critical");
        } else if (latestNetworkSpeed >= 1) {
            networkStatus.textContent = "Moderate";
            networkCard.classList.add("status-warning");
        } else {
            networkStatus.textContent = "Idle";
            networkCard.classList.add("status-normal");
        }


        historyNetworkChart.data.labels = labels;
        historyNetworkChart.data.datasets[0].data = downloadData;
        historyNetworkChart.data.datasets[1].data = uploadData;
        historyNetworkChart.update();

        status.textContent =
            `Displaying ${history.length} measurements from the last ${selectedRange} minutes.`;

    } catch (error) {
        console.error("Historical monitoring error:", error);
        status.textContent =
            "Unable to load historical measurements.";
    }
}

document.getElementById("history-range")
    .addEventListener("change", loadHistoricalData);

document.getElementById("refresh-history")
    .addEventListener("click", loadHistoricalData);

document.getElementById("export-history")
    .addEventListener("click", () => {
        const range = document.getElementById("history-range").value;
        window.location.href = `/api/export?minutes=${range}`;
    });

loadHistoricalData();


document.getElementById("windows-history-range")
    .addEventListener("change", loadWindowsHistoricalData);

document.getElementById("refresh-windows-history")
    .addEventListener("click", loadWindowsHistoricalData);

loadWindowsHistoricalData();

// QEMU / ARM historical controls
document.getElementById("arm-history-range")
    .addEventListener("change", loadArmHistoricalData);

document.getElementById("refresh-arm-history")
    .addEventListener("click", loadArmHistoricalData);

loadArmHistoricalData();

// Automatically refresh historical charts every 10 seconds
setInterval(loadHistoricalData, 10000);
setInterval(loadWindowsHistoricalData, 10000);
setInterval(loadArmHistoricalData, 10000);

// Start monitoring
updateDashboard();
setInterval(updateDashboard, 2000);

// Windows Host Monitoring
async function updateWindowsMetrics() {
    try {
        const response = await fetch("/api/windows-metrics");

        if (!response.ok) {
            throw new Error("Windows metrics unavailable");
        }

        const data = await response.json();

        setConnectionStatus("windows-connection", true);

        document.getElementById("windows-cpu").textContent =
            Number(data.cpu_usage).toFixed(1) + "%";

        document.getElementById("windows-ram").textContent =
            Number(data.ram_usage).toFixed(1) + "%";

        document.getElementById("windows-ram-details").textContent =
            `${data.ram_used_gb} / ${data.ram_total_gb} GB`;

        document.getElementById("windows-disk").textContent =
            Number(data.disk_usage).toFixed(1) + "%";

        document.getElementById("windows-disk-details").textContent =
            `${data.disk_used_gb} / ${data.disk_total_gb} GB`;

        // Windows Network Monitoring
        document.getElementById("windows-download").textContent =
            Number(data.download_mbps).toFixed(3) + " Mbps";

        document.getElementById("windows-upload").textContent =
            Number(data.upload_mbps).toFixed(3) + " Mbps";

        document.getElementById("windows-total-download").textContent =
            (Number(data.bytes_received) / 1000000).toFixed(2) + " MB";

        document.getElementById("windows-total-upload").textContent =
            (Number(data.bytes_sent) / 1000000).toFixed(2) + " MB";

        // Windows System Health Monitoring
        const windowsMetrics = [
            { name: "CPU", value: Number(data.cpu_usage), warning: 80, critical: 95 },
            { name: "RAM", value: Number(data.ram_usage), warning: 80, critical: 95 },
            { name: "Disk", value: Number(data.disk_usage), warning: 80, critical: 90 }
        ];

        const windowsAlerts = [];
        let windowsHealth = "healthy";

        windowsMetrics.forEach(metric => {
            if (metric.value >= metric.critical) {
                windowsAlerts.push({
                    name: metric.name,
                    status: "critical",
                    message: `${metric.name} usage is critical: ${metric.value.toFixed(1)}%`
                });
                windowsHealth = "critical";
            } else if (metric.value >= metric.warning) {
                windowsAlerts.push({
                    name: metric.name,
                    status: "warning",
                    message: `${metric.name} usage is high: ${metric.value.toFixed(1)}%`
                });

                if (windowsHealth !== "critical") {
                    windowsHealth = "warning";
                }
            }
        });

        const healthIndicator = document.getElementById("windows-overall-health");
        const healthIcon = document.getElementById("windows-health-icon");
        const healthText = document.getElementById("windows-health-text");
        const alertsContainer = document.getElementById("windows-alerts");

        healthIndicator.classList.remove("healthy", "warning", "critical");
        healthIndicator.classList.add(windowsHealth);

        if (windowsHealth === "critical") {
            healthIcon.textContent = "!";
            healthText.textContent = "Windows System Critical";
        } else if (windowsHealth === "warning") {
            healthIcon.textContent = "!";
            healthText.textContent = "Windows System Warning";
        } else {
            healthIcon.textContent = "✓";
            healthText.textContent = "Windows System Healthy";
        }

        alertsContainer.innerHTML = windowsAlerts.length
            ? windowsAlerts.map(alert =>
                `<div class="windows-alert ${alert.status}">${alert.message}</div>`
              ).join("")
            : "";

        document.getElementById("windows-timestamp").textContent =
            "Last updated: " + new Date(data.timestamp).toLocaleTimeString();

    } catch (error) {
        setConnectionStatus("windows-connection", false);

        document.getElementById("windows-timestamp").textContent =
            "Windows metrics unavailable";
        console.error("Windows monitoring error:", error);
    }
}

updateWindowsMetrics();
setInterval(updateWindowsMetrics, 2000);



// =========================================
// QEMU / ARM LIVE MONITORING
// =========================================

let previousArmNetworkSample = null;
let isArmMetricsRequestRunning = false;

async function updateArmMetrics() {
    if (isArmMetricsRequestRunning) return;

    isArmMetricsRequestRunning = true;

    try {
        const response = await fetch("/api/arm-metrics", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("ARM metrics unavailable");
        }

        const data = await response.json();

        if (!data.cpu || !data.memory || !data.disk ||
            !data.network || !data.system) {
            throw new Error("Invalid ARM metrics response");
        }

        setConnectionStatus("arm-connection", true);

        // CPU monitoring
        const cpuUsage = Number(data.cpu.usage_percent);

        document.getElementById("arm-cpu-value").textContent =
            cpuUsage.toFixed(1) + "%";

        document.getElementById("arm-cpu-architecture").textContent =
            data.system.architecture || "--";

        document.getElementById("arm-cpu-model").textContent =
            "Cortex-A9";

        document.getElementById("arm-cpu-status").textContent =
            "Monitoring";

        // Memory monitoring
        const memoryUsage = Number(data.memory.usage_percent);

        document.getElementById("arm-memory-value").textContent =
            memoryUsage.toFixed(1) + "%";

        document.getElementById("arm-memory-total").textContent =
            Number(data.memory.total_mb).toFixed(1) + " MB";

        document.getElementById("arm-memory-used").textContent =
            Number(data.memory.used_mb).toFixed(1) + " MB";

        document.getElementById("arm-memory-available").textContent =
            Number(data.memory.available_mb).toFixed(1) + " MB";

        // Disk monitoring
        const diskUsage = Number(data.disk.usage_percent);

        document.getElementById("arm-disk-value").textContent =
            diskUsage.toFixed(1) + "%";

        document.getElementById("arm-disk-total").textContent =
            Number(data.disk.total_mb).toFixed(1) + " MB";

        document.getElementById("arm-disk-used").textContent =
            Number(data.disk.used_mb).toFixed(1) + " MB";

        document.getElementById("arm-disk-free").textContent =
            Number(data.disk.free_mb).toFixed(1) + " MB";

        // ARM System Health Assessment
        const healthMetrics = [
            { name: "CPU", value: cpuUsage, warning: 80, critical: 95 },
            { name: "Memory", value: memoryUsage, warning: 80, critical: 95 },
            { name: "Disk", value: diskUsage, warning: 80, critical: 90 }
        ];

        const hasCritical = healthMetrics.some(
            metric => Number(metric.value) >= metric.critical
        );

        const hasWarning = healthMetrics.some(
            metric => Number(metric.value) >= metric.warning
        );

        const armOverallHealth =
            document.getElementById("arm-overall-health");

        const armHealthIcon =
            document.getElementById("arm-health-icon");

        const armHealthText =
            document.getElementById("arm-health-text");

        armOverallHealth.classList.remove(
            "healthy", "warning", "critical"
        );

        if (hasCritical) {
            armOverallHealth.classList.add("critical");
            armHealthIcon.textContent = "!";
            armHealthText.textContent = "ARM System Critical";
        } else if (hasWarning) {
            armOverallHealth.classList.add("warning");
            armHealthIcon.textContent = "!";
            armHealthText.textContent = "ARM System Warning";
        } else {
            armOverallHealth.classList.add("healthy");
            armHealthIcon.textContent = "✓";
            armHealthText.textContent = "ARM System Healthy";
        }

        document.getElementById("arm-health-cards").innerHTML =
            healthMetrics.map(metric => {
                const rawValue = Number(metric.value);
                const value = Number.isFinite(rawValue)
                    ? Math.max(0, Math.min(100, rawValue))
                    : 0;

                let status = "Healthy";
                let statusClass = "healthy";
                let icon = "✓";

                if (value >= metric.critical) {
                    status = "Critical";
                    statusClass = "critical";
                    icon = "!";
                } else if (value >= metric.warning) {
                    status = "Warning";
                    statusClass = "warning";
                    icon = "!";
                }

                return `
                    <div class="health-card ${statusClass}">
                        <div class="health-card-header">
                            <h3>${metric.name}</h3>
                            <span class="health-status">${icon} ${status}</span>
                        </div>

                        <div class="health-percentage">
                            ${value.toFixed(1)}<span>%</span>
                        </div>

                        <div class="health-progress">
                            <div class="health-progress-fill"
                                 style="width: ${value}%"></div>
                        </div>

                        <p>Resource utilization</p>
                    </div>
                `;
            }).join("");

        // Network monitoring
        const received = Number(data.network.bytes_received);
        const sent = Number(data.network.bytes_sent);
        const now = Date.now();

        let downloadMbps = 0;
        let uploadMbps = 0;

        if (previousArmNetworkSample !== null) {
            const elapsedSeconds =
                (now - previousArmNetworkSample.time) / 1000;

            if (elapsedSeconds > 0) {
                const receivedDelta =
                    received - previousArmNetworkSample.received;

                const sentDelta =
                    sent - previousArmNetworkSample.sent;

                if (receivedDelta >= 0 && sentDelta >= 0) {
                    downloadMbps =
                        (receivedDelta * 8) / elapsedSeconds / 1000000;

                    uploadMbps =
                        (sentDelta * 8) / elapsedSeconds / 1000000;
                }
            }
        }

        previousArmNetworkSample = {
            received: received,
            sent: sent,
            time: now
        };

        // Update ARM live chart data
        const armTimeLabel = new Date().toLocaleTimeString();

        armLiveLabels.push(armTimeLabel);
        armCpuHistory.push(cpuUsage);
        armMemoryHistory.push(memoryUsage);
        armDiskHistory.push(diskUsage);
        armDownloadHistory.push(downloadMbps);
        armUploadHistory.push(uploadMbps);

        // Keep only the latest 20 measurements
        if (armLiveLabels.length > MAX_POINTS) {
            armLiveLabels.shift();
            armCpuHistory.shift();
            armMemoryHistory.shift();
            armDiskHistory.shift();
            armDownloadHistory.shift();
            armUploadHistory.shift();
        }

        // Refresh all ARM live charts
        [
            armCpuChart,
            armMemoryChart,
            armDiskChart,
            armNetworkChart
        ].forEach(chart => chart.update("none"));


        document.getElementById("arm-network-value").textContent =
            `↓ ${downloadMbps.toFixed(3)} Mbps | ↑ ${uploadMbps.toFixed(3)} Mbps`;

        document.getElementById("arm-network-received").textContent =
            (received / 1000000).toFixed(3) + " MB";

        document.getElementById("arm-network-sent").textContent =
            (sent / 1000000).toFixed(3) + " MB";

        document.getElementById("arm-network-interface").textContent =
            "eth0";

        // System information
        document.getElementById("arm-system-info").textContent =
            `${data.system.hostname} | ${data.system.operating_system} | ${data.system.platform}`;

        // Uptime
        document.getElementById("arm-uptime-value").textContent =
            formatUptime(Number(data.uptime_seconds));

        // Last update
        document.getElementById("arm-timestamp").textContent =
            "Last updated: " +
            new Date(data.timestamp).toLocaleTimeString();

    } catch (error) {
        setConnectionStatus("arm-connection", false);

        previousArmNetworkSample = null;

        document.getElementById("arm-cpu-status").textContent =
            "Disconnected";

        document.getElementById("arm-timestamp").textContent =
            "ARM metrics unavailable";

        console.error("ARM monitoring error:", error);
    } finally {
        isArmMetricsRequestRunning = false;
    }
}

// Start QEMU / ARM monitoring
updateArmMetrics();
setInterval(updateArmMetrics, 2000);




// =========================================
// QEMU / ARM PROCESS MONITORING
// =========================================

let armProcessesData = [];

function renderArmProcesses() {
    const tableBody = document.getElementById("arm-process-table-body");
    const searchInput = document.getElementById("arm-process-search");

    if (!tableBody || !searchInput) return;

    const searchTerm = searchInput.value.trim().toLowerCase();

    const filteredProcesses = armProcessesData.filter(process =>
        String(process.pid).includes(searchTerm) ||
        String(process.name).toLowerCase().includes(searchTerm)
    );

    tableBody.replaceChildren();

    if (filteredProcesses.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = searchTerm
            ? "No matching processes found."
            : "No process information available.";

        row.appendChild(cell);
        tableBody.appendChild(row);
        return;
    }

    filteredProcesses.forEach(process => {
        const row = document.createElement("tr");

        const values = [
            process.pid,
            process.name,
            `${Number(process.cpu_percent).toFixed(2)}%`,
            `${Number(process.memory_mb).toFixed(2)} MB`
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const stateCell = document.createElement("td");
        const stateBadge = document.createElement("span");

        stateBadge.className =
            "arm-process-state " +
            String(process.state).toLowerCase().replace(/\s+/g, "-");

        stateBadge.textContent = process.state;

        stateCell.appendChild(stateBadge);
        row.appendChild(stateCell);

        tableBody.appendChild(row);
    });
}


async function loadArmProcesses() {
    const status = document.getElementById("arm-process-status");
    const count = document.getElementById("arm-process-count");

    try {
        const response = await fetch("/api/arm-processes");

        if (!response.ok) {
            throw new Error(`ARM process API returned ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data.processes)) {
            throw new Error("Invalid ARM process data.");
        }

        armProcessesData = data.processes;

        count.textContent = data.process_count ?? armProcessesData.length;

        renderArmProcesses();

        status.textContent =
            `Last updated: ${new Date().toLocaleTimeString()} · Refreshing every 5 seconds`;

    } catch (error) {
        status.textContent = "ARM process monitoring unavailable.";

        console.error("ARM process monitoring error:", error);
    }
}


// Search processes instantly
document.getElementById("arm-process-search")
    ?.addEventListener("input", renderArmProcesses);


// Start ARM process monitoring independently
loadArmProcesses();
setInterval(loadArmProcesses, 5000);


// =========================================
// SIDEBAR NAVIGATION
// =========================================

const pageInformation = {
    overview: {
        title: "Overview",
        description: "Real-time overview of your system performance."
    },
    windows: {
        title: "Windows Host",
        description: "Physical laptop resource usage and network activity."
    },
    ubuntu: {
        title: "Ubuntu / WSL",
        description: "Detailed Linux environment performance monitoring."
    },
    arm: {
        title: "QEMU / ARM",
        description: "Real-time monitoring of your emulated Buildroot ARM Linux system."
    },
    history: {
        title: "Historical Data",
        description: "Explore system performance trends over time."
    },
    processes: {
        title: "Processes",
        description: "Monitor processes consuming system resources."
    }
};

document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
        const selectedPage = button.dataset.page;
        const page = document.getElementById(`page-${selectedPage}`);

        if (!page) return;

        // Hide all pages
        document.querySelectorAll(".page-view").forEach(view => {
            view.classList.remove("active");
        });

        // Display selected page
        page.classList.add("active");

        // Update navigation selection
        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        // Update page heading
        const information = pageInformation[selectedPage];

        document.getElementById("page-title").textContent =
            information.title;

        document.getElementById("breadcrumb-page").textContent =
            information.title;

        document.getElementById("page-description").textContent =
            information.description;

        // Resize charts after the page becomes visible
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                page.querySelectorAll("canvas").forEach(canvas => {
                    const chart = Chart.getChart(canvas);

                    if (chart) {
                        chart.resize();
                    }
                });
            });
        });
    });
});
