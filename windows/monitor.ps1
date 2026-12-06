$ErrorActionPreference = "Stop"

$windowReceived = $null
$windowSent = $null
$windowStartTime = Get-Date
$downloadMbps = 0
$uploadMbps = 0

while ($true) {
    try {
        # CPU
        $cpu = Get-CimInstance Win32_Processor |
            Measure-Object -Property LoadPercentage -Average

        # RAM
        $os = Get-CimInstance Win32_OperatingSystem
        $totalRAM = [math]::Round($os.TotalVisibleMemorySize / 1MB, 2)
        $freeRAM = [math]::Round($os.FreePhysicalMemory / 1MB, 2)
        $usedRAM = [math]::Round($totalRAM - $freeRAM, 2)
        $ramPercent = [math]::Round(($usedRAM / $totalRAM) * 100, 2)

        # Disk
        $disk = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'"
        $totalDisk = [math]::Round($disk.Size / 1GB, 2)
        $usedDisk = [math]::Round(($disk.Size - $disk.FreeSpace) / 1GB, 2)
        $diskPercent = [math]::Round(($usedDisk / $totalDisk) * 100, 2)

        # Network counters
        $network = Get-NetAdapterStatistics -ErrorAction Stop

        $received = ($network | Measure-Object ReceivedBytes -Sum).Sum
        $sent = ($network | Measure-Object SentBytes -Sum).Sum

        $currentTime = Get-Date

        if ($null -eq $windowReceived) {
            $windowReceived = $received
            $windowSent = $sent
            $windowStartTime = $currentTime
        }
        else {
            $elapsed = ($currentTime - $windowStartTime).TotalSeconds

            if ($elapsed -ge 10) {
                $downloadMbps = [math]::Max(0.0, (($received - $windowReceived) * 8.0 / $elapsed / 1000000.0))
                $uploadMbps = [math]::Max(0.0, (($sent - $windowSent) * 8.0 / $elapsed / 1000000.0))

                $windowReceived = $received
                $windowSent = $sent
                $windowStartTime = $currentTime
            }
        }

        $result = @{
            cpu_usage = [math]::Round($cpu.Average, 2)
            ram_total_gb = $totalRAM
            ram_used_gb = $usedRAM
            ram_usage = $ramPercent
            disk_total_gb = $totalDisk
            disk_used_gb = $usedDisk
            disk_usage = $diskPercent
            download_mbps = [math]::Round($downloadMbps, 3)
            upload_mbps = [math]::Round($uploadMbps, 3)
            bytes_received = [long]$received
            bytes_sent = [long]$sent
            timestamp = $currentTime.ToString("o")
        }

        $result | ConvertTo-Json -Compress |
            Set-Content "$HOME\laptop-monitor\windows_metrics.json"


    }
    catch {
        Write-Host "Monitoring error: $_" -ForegroundColor Red
    }

    Start-Sleep -Seconds 2
}
