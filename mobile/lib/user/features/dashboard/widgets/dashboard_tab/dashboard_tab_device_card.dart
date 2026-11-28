part of 'dashboard_tab_view.dart';

class _DashboardDeviceCard extends StatelessWidget {
  const _DashboardDeviceCard({
    required this.device,
    this.childNodes = const <CustomerDeviceSummary>[],
    this.isNestedChild = false,
  });

  final CustomerDeviceSummary device;
  final List<CustomerDeviceSummary> childNodes;
  final bool isNestedChild;

  @override
  Widget build(BuildContext context) {
    final displayName = device.displayName.isEmpty
        ? (device.espId.isEmpty ? 'Device' : device.espId)
        : device.displayName;
    final lastUpdated = _formatFullDateTime(
      device.lastHeartbeat,
      device.createdAt,
    );
    final modeLabel = device.isOnline ? 'Online' : 'Offline';
    final hasMotor =
        device.motor != null ||
        device.componentDetails.any((c) => c.type.toUpperCase() == 'MOTOR');

    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () {
          Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => DeviceDetailsScreen(device: device),
            ),
          );
        },
        child: Ink(
          padding: EdgeInsets.symmetric(
            horizontal: isNestedChild ? 12 : 14,
            vertical: isNestedChild ? 12 : 16,
          ),
          decoration: BoxDecoration(
            color: isNestedChild
                ? const Color(0xFFF8FAFC)
                : AppColors.white,
            borderRadius: BorderRadius.circular(isNestedChild ? 14 : 18),
            border: Border.all(
              color: isNestedChild
                  ? AppColors.primaryTeal.withValues(alpha: 0.35)
                  : AppColors.lightGreyText,
            ),
            boxShadow: isNestedChild
                ? const []
                : const [
                    BoxShadow(
                      color: AppColors.shadow,
                      blurRadius: 10,
                      offset: Offset(0, 4),
                    ),
                  ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                displayName,
                                style: TextStyle(
                                  fontSize: isNestedChild ? 15 : 18,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.darkText,
                                ),
                              ),
                            ),
                            if (device.isMasterGateway || device.isLoRaNode) ...[
                              const SizedBox(width: 8),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 7,
                                  vertical: 2,
                                ),
                                decoration: BoxDecoration(
                                  color: device.isMasterGateway
                                      ? AppColors.primaryTeal.withValues(alpha: 0.12)
                                      : AppColors.blue.withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  device.isMasterGateway ? 'MASTER' : 'LoRa',
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w700,
                                    color: device.isMasterGateway
                                        ? AppColors.primaryTeal
                                        : AppColors.blue,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                        if (!isNestedChild &&
                            device.isLoRaNode &&
                            device.parentDisplayName.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(
                            'Via: ${device.parentDisplayName}',
                            style: const TextStyle(
                              fontSize: 11,
                              color: AppColors.blue,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            const Icon(
                              Icons.timer_outlined,
                              size: 14,
                              color: AppColors.greyText,
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Text(
                                device.signalRssi != null
                                    ? '$lastUpdated · ${device.signalRssi} dBm'
                                    : lastUpdated,
                                style: const TextStyle(
                                  fontSize: 13,
                                  color: AppColors.greyText,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: device.isOnline
                              ? AppColors.accentGreen.withValues(alpha: 0.12)
                              : AppColors.lightGreyText.withValues(alpha: 0.4),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          modeLabel,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: device.isOnline
                                ? AppColors.accentGreen
                                : AppColors.greyText,
                          ),
                        ),
                      ),
                      if (device.batteryPercentage >= 0) ...[
                        const SizedBox(height: 4),
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              _getBatteryIcon(device.batteryPercentage),
                              size: 14,
                              color: device.batteryPercentage <= 10
                                  ? AppColors.error
                                  : AppColors.accentGreen,
                            ),
                            const SizedBox(width: 2),
                            Text(
                              '${device.batteryPercentage.toInt()}%',
                              style: TextStyle(
                                fontSize: 12,
                                color: device.batteryPercentage <= 10
                                    ? AppColors.error
                                    : AppColors.accentGreen,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 8),
              const Divider(height: 1),
              if (device.sensors.isNotEmpty) ...[
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    for (final sensor in device.sensors)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: AppColors.blue.withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: AppColors.blue.withValues(alpha: 0.2),
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.water_drop_rounded,
                              size: 13,
                              color: AppColors.blue,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              '${sensor.name.trim().isEmpty || sensor.name.trim().toLowerCase() == "sensor" ? "Tank" : sensor.name.trim()}: ${sensor.currentLevel != null ? "${sensor.currentLevel!.toStringAsFixed(0)}%" : "--"}',
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: AppColors.darkText,
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ],
              if (hasMotor) ...[
                const SizedBox(height: 12),
                InkWell(
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => MotorSettingScreen(device: device),
                      ),
                    );
                  },
                  child: _MotorSection(device: device),
                ),
              ],
              const SizedBox(height: 12),
              InkWell(
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => ValveSettingScreen(device: device),
                    ),
                  );
                },
                child: _ValvesSection(device: device),
              ),
              if (childNodes.isNotEmpty) ...[
                const SizedBox(height: 14),
                Row(
                  children: [
                    const Icon(
                      Icons.sensors_rounded,
                      size: 16,
                      color: AppColors.primaryTeal,
                    ),
                    const SizedBox(width: 6),
                    Text(
                      'Connected LoRa Nodes (${childNodes.length})',
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: AppColors.primaryTeal,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                for (var i = 0; i < childNodes.length; i++) ...[
                  _DashboardDeviceCard(
                    device: childNodes[i],
                    isNestedChild: true,
                  ),
                  if (i < childNodes.length - 1) const SizedBox(height: 8),
                ],
              ],
            ],
          ),
        ),
      ),
    );
  }
}

String _formatFullDateTime(String primary, String fallback) {
  final source = primary.isNotEmpty ? primary : fallback;
  return AppDateTimeFormatter.formatString(source);
}

IconData _getBatteryIcon(double percentage) {
  if (percentage >= 90) return Icons.battery_full_rounded;
  if (percentage >= 70) return Icons.battery_6_bar_rounded;
  if (percentage >= 50) return Icons.battery_4_bar_rounded;
  if (percentage >= 30) return Icons.battery_2_bar_rounded;
  if (percentage >= 10) return Icons.battery_1_bar_rounded;
  return Icons.battery_0_bar_rounded;
}
