import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:wms/core/core.dart';
import 'package:wms/shared/shared.dart';
import 'package:wms/user/features/dashboard/dashboard.dart';

class MotorSettingScreen extends ConsumerStatefulWidget {
  const MotorSettingScreen({required this.device, super.key});

  final CustomerDeviceSummary device;

  @override
  ConsumerState<MotorSettingScreen> createState() => _MotorSettingScreenState();
}

class _ClusterValveOption {
  const _ClusterValveOption({
    required this.componentId,
    required this.label,
    required this.deviceName,
  });

  final int componentId;
  final String label;
  final String deviceName;
}

class _ClusterSensorOption {
  const _ClusterSensorOption({
    required this.componentId,
    required this.label,
    required this.deviceName,
  });

  final String componentId;
  final String label;
  final String deviceName;
}

class _MotorSettingScreenState extends ConsumerState<MotorSettingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _minController = TextEditingController();
  final _maxController = TextEditingController();
  final _onDelayController = TextEditingController(text: '5');
  final _offLeadController = TextEditingController(text: '5');

  String? _appliedSettingsKey;
  String _selectedMode = 'LEVEL';
  String? _selectedSensorId;
  Set<int> _selectedValveIds = <int>{};

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(() async {
      final args = MotorSettingArgs(
        espId: widget.device.espId,
        initialComponents: widget.device.componentDetails,
        initialMotor: widget.device.motor,
      );
      final error = await ref
          .read(motorSettingProvider(args))
          .ensureInitialDataLoaded();
      if (error != null && mounted) {
        showAppSnackBar(
          context,
          error,
          status: AppSnackBarStatus.error,
        );
      }
    });
  }

  @override
  void dispose() {
    _minController.dispose();
    _maxController.dispose();
    _onDelayController.dispose();
    _offLeadController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(currentAuthSessionProvider);
    final isAdmin = (session?.role ?? '').trim().toUpperCase() == 'ADMIN';

    final args = MotorSettingArgs(
      espId: widget.device.espId,
      initialComponents: widget.device.componentDetails,
      initialMotor: widget.device.motor,
    );
    final controller = ref.watch(motorSettingProvider(args));
    final state = controller.state;
    final settings = state.settings;

    final dashboardDevices =
        ref.watch(customerDashboardDevicesProvider).asData?.value ??
        const <CustomerDeviceSummary>[];
    final clusterDevices = _resolveClusterDevices(dashboardDevices);
    final clusterValves = _collectClusterValves(clusterDevices);
    final clusterSensors = _collectClusterSensors(
      clusterDevices,
      controller.sensorComponent,
    );

    final settingsKey = settings == null
        ? null
        : '${settings.mode}|${settings.sensorId}|${settings.minLevel}|${settings.maxLevel}|${settings.linkedValveIds.join(",")}|${settings.onDelaySecs}|${settings.offLeadSecs}|${settings.lastSyncedAt}';

    if (settingsKey != null && settingsKey != _appliedSettingsKey) {
      final resolvedSettings = settings!;
      _selectedMode = resolvedSettings.isInterlockMode
          ? 'VALVE_INTERLOCK'
          : 'LEVEL';
      _minController.text = resolvedSettings.minLevel > 0
          ? '${resolvedSettings.minLevel}'
          : '';
      _maxController.text = resolvedSettings.maxLevel > 0
          ? '${resolvedSettings.maxLevel}'
          : '';
      _selectedSensorId = resolvedSettings.sensorId.isNotEmpty
          ? resolvedSettings.sensorId
          : (clusterSensors.isNotEmpty ? clusterSensors.first.componentId : null);
      _selectedValveIds = resolvedSettings.linkedValveIds.toSet();
      _onDelayController.text = '${resolvedSettings.onDelaySecs}';
      _offLeadController.text = '${resolvedSettings.offLeadSecs}';
      _appliedSettingsKey = settingsKey;
    } else if (_selectedSensorId == null && clusterSensors.isNotEmpty) {
      _selectedSensorId = clusterSensors.first.componentId;
    }

    final effectiveMode = isAdmin ? _selectedMode : 'LEVEL';
    final motorComponent = controller.motorComponent;
    final hasMotor = motorComponent?.componentId.trim().isNotEmpty == true;
    final hasSensor =
        (_selectedSensorId ?? controller.sensorComponent?.componentId ?? '')
            .trim()
            .isNotEmpty;

    final canSubmit =
        !state.isSubmitting &&
        !state.isLoadingComponents &&
        !state.isLoadingSettings &&
        hasMotor &&
        (effectiveMode == 'VALVE_INTERLOCK'
            ? _selectedValveIds.isNotEmpty
            : hasSensor);

    return Scaffold(
      backgroundColor: AppColors.white,
      appBar: AppBar(
        title: const Text('Motor Setting'),
        backgroundColor: AppColors.white,
        surfaceTintColor: AppColors.white,
        elevation: 2,
        shadowColor: const Color(0x26000000),
      ),
      body: AppPageBody(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            AppSectionCard(
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _ReadOnlyDetailRow(
                      label: 'Last Synced',
                      value: _formatLastSyncedAt(settings?.lastSyncedAt ?? ''),
                    ),
                    if ((settings?.syncStatus ?? '').isNotEmpty) ...[
                      const SizedBox(height: 12),
                      _ReadOnlyDetailRow(
                        label: 'Sync Status',
                        value: settings!.syncStatus,
                      ),
                    ],
                    const SizedBox(height: 12),
                    _ReadOnlyDetailRow(
                      label: 'Motor Pin',
                      value: _formatGpioValue(motorComponent),
                    ),
                    if (isAdmin) ...[
                      const SizedBox(height: 16),
                      const Text(
                        'Automation Mode',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: AppColors.darkText,
                        ),
                      ),
                      const SizedBox(height: 8),
                      SizedBox(
                        width: double.infinity,
                        child: SegmentedButton<String>(
                          segments: const [
                            ButtonSegment<String>(
                              value: 'LEVEL',
                              label: Text('Tank Level'),
                              icon: Icon(Icons.water_drop_outlined, size: 16),
                            ),
                            ButtonSegment<String>(
                              value: 'VALVE_INTERLOCK',
                              label: Text('Valve Interlock'),
                              icon: Icon(Icons.alt_route_rounded, size: 16),
                            ),
                          ],
                          selected: {_selectedMode},
                          onSelectionChanged: (selection) {
                            setState(() {
                              _selectedMode = selection.first;
                            });
                          },
                        ),
                      ),
                    ] else if (settings?.isInterlockMode == true) ...[
                      const SizedBox(height: 14),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFFF8E1),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: const Color(0xFFFFD54F)),
                        ),
                        child: const Text(
                          'Valve Interlock is currently active (managed by Admin). Saving Tank Level thresholds will switch to Level mode.',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF795548),
                          ),
                        ),
                      ),
                    ],
                    const SizedBox(height: 16),
                    if (effectiveMode == 'VALVE_INTERLOCK') ...[
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'Linked Valves (${_selectedValveIds.length}/16)',
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: AppColors.darkText,
                            ),
                          ),
                          if (clusterValves.isNotEmpty)
                            TextButton(
                              onPressed: () {
                                final maxSelectable = clusterValves
                                    .take(16)
                                    .map((v) => v.componentId)
                                    .toSet();
                                final allSelected = maxSelectable.every(
                                  _selectedValveIds.contains,
                                );
                                setState(() {
                                  _selectedValveIds = allSelected
                                      ? <int>{}
                                      : maxSelectable;
                                });
                              },
                              style: TextButton.styleFrom(
                                foregroundColor: AppColors.primaryTeal,
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 4,
                                ),
                                minimumSize: Size.zero,
                                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                              ),
                              child: Text(
                                clusterValves
                                        .take(16)
                                        .every(
                                          (v) => _selectedValveIds.contains(
                                            v.componentId,
                                          ),
                                        )
                                    ? 'Unselect All'
                                    : 'Select All',
                                style: const TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      if (clusterValves.isEmpty)
                        const Text(
                          'No valves available in this device cluster.',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.greyText,
                          ),
                        )
                      else
                        Container(
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: AppColors.lightGreyText),
                          ),
                          child: Column(
                            children: [
                              for (var i = 0; i < clusterValves.length; i++) ...[
                                CheckboxListTile(
                                  dense: true,
                                  value: _selectedValveIds.contains(
                                    clusterValves[i].componentId,
                                  ),
                                  activeColor: AppColors.primaryTeal,
                                  title: Text(
                                    clusterValves[i].label,
                                    style: const TextStyle(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                  subtitle: Text(
                                    clusterValves[i].deviceName,
                                    style: const TextStyle(fontSize: 11),
                                  ),
                                  onChanged: (checked) {
                                    setState(() {
                                      if (checked == true) {
                                        if (_selectedValveIds.length < 16) {
                                          _selectedValveIds.add(
                                            clusterValves[i].componentId,
                                          );
                                        }
                                      } else {
                                        _selectedValveIds.remove(
                                          clusterValves[i].componentId,
                                        );
                                      }
                                    });
                                  },
                                ),
                                if (i < clusterValves.length - 1)
                                  const Divider(height: 1),
                              ],
                            ],
                          ),
                        ),
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _onDelayController,
                        keyboardType: TextInputType.number,
                        inputFormatters: [
                          FilteringTextInputFormatter.digitsOnly,
                        ],
                        decoration: _inputDecoration(
                          labelText: 'ON Delay (Seconds, 0–600)',
                          hintText: '5',
                        ),
                        validator: (val) => _validateRange(
                          val,
                          label: 'ON Delay',
                          min: 0,
                          max: 600,
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _offLeadController,
                        keyboardType: TextInputType.number,
                        inputFormatters: [
                          FilteringTextInputFormatter.digitsOnly,
                        ],
                        decoration: _inputDecoration(
                          labelText: 'OFF Lead Time (Seconds, 0–15)',
                          hintText: '5',
                        ),
                        validator: (val) => _validateRange(
                          val,
                          label: 'OFF Lead Time',
                          min: 0,
                          max: 15,
                        ),
                      ),
                    ] else ...[
                      if (clusterSensors.length > 1) ...[
                        DropdownButtonFormField<String>(
                          initialValue: clusterSensors.any(
                                (s) => s.componentId == _selectedSensorId,
                              )
                              ? _selectedSensorId
                              : clusterSensors.first.componentId,
                          decoration: _inputDecoration(
                            labelText: 'Tank Sensor',
                            hintText: 'Select sensor',
                          ),
                          items: clusterSensors
                              .map(
                                (sensor) => DropdownMenuItem<String>(
                                  value: sensor.componentId,
                                  child: Text(
                                    '${sensor.label} (${sensor.deviceName})',
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              )
                              .toList(),
                          onChanged: (value) {
                            setState(() {
                              _selectedSensorId = value;
                            });
                          },
                        ),
                        const SizedBox(height: 12),
                      ] else ...[
                        _ReadOnlyDetailRow(
                          label: 'Sensor',
                          value: clusterSensors.isNotEmpty
                              ? '${clusterSensors.first.label} (${clusterSensors.first.deviceName})'
                              : _formatGpioValue(controller.sensorComponent),
                        ),
                        const SizedBox(height: 12),
                      ],
                      TextFormField(
                        controller: _minController,
                        keyboardType: TextInputType.number,
                        inputFormatters: [
                          FilteringTextInputFormatter.digitsOnly,
                        ],
                        autovalidateMode: AutovalidateMode.onUserInteraction,
                        decoration: _inputDecoration(
                          labelText: 'Min',
                          hintText: 'Enter minimum value',
                        ),
                        validator: _validateMin,
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _maxController,
                        keyboardType: TextInputType.number,
                        inputFormatters: [
                          FilteringTextInputFormatter.digitsOnly,
                        ],
                        autovalidateMode: AutovalidateMode.onUserInteraction,
                        decoration: _inputDecoration(
                          labelText: 'Max',
                          hintText: 'Enter maximum value',
                        ),
                        validator: _validateMax,
                      ),
                    ],
                    if (!canSubmit) ...[
                      const SizedBox(height: 12),
                      Text(
                        state.isLoadingComponents
                            ? 'Loading component details...'
                            : state.isLoadingSettings
                            ? 'Loading motor settings...'
                            : !hasMotor
                            ? 'No motor component found on this device.'
                            : effectiveMode == 'VALVE_INTERLOCK'
                            ? 'Select at least 1 valve to configure interlock.'
                            : 'A sensor component is required for Tank Level mode.',
                        style: const TextStyle(
                          color: AppColors.greyText,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton(
                        onPressed: canSubmit
                            ? () => _submit(
                                controller: ref.read(motorSettingProvider(args)),
                                effectiveMode: effectiveMode,
                              )
                            : null,
                        style: FilledButton.styleFrom(
                          backgroundColor: AppColors.primaryTeal,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        child: state.isSubmitting
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: AppColors.white,
                                ),
                              )
                            : const Text(
                                'Submit',
                                style: TextStyle(fontWeight: FontWeight.w700),
                              ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  List<CustomerDeviceSummary> _resolveClusterDevices(
    List<CustomerDeviceSummary> allDevices,
  ) {
    final rootEspId = widget.device.parentEspId.isNotEmpty
        ? widget.device.parentEspId
        : widget.device.espId;
    final matching = allDevices
        .where(
          (d) =>
              d.espId == widget.device.espId ||
              d.espId == rootEspId ||
              (rootEspId.isNotEmpty && d.parentEspId == rootEspId),
        )
        .toList();
    if (matching.isEmpty) {
      return [widget.device];
    }
    return matching;
  }

  List<_ClusterValveOption> _collectClusterValves(
    List<CustomerDeviceSummary> clusterDevices,
  ) {
    final seen = <int>{};
    final result = <_ClusterValveOption>[];
    for (final dev in clusterDevices) {
      final devName = dev.displayName.isEmpty ? dev.espId : dev.displayName;
      for (final valve in dev.valves) {
        final id = int.tryParse(valve.componentId.trim());
        if (id != null && seen.add(id)) {
          result.add(
            _ClusterValveOption(
              componentId: id,
              label: valve.name.isEmpty ? 'Valve $id' : valve.name,
              deviceName: devName,
            ),
          );
        }
      }
      for (final comp in dev.componentDetails) {
        if (comp.type.trim().toUpperCase() == 'VALVE') {
          final id = int.tryParse(comp.componentId.trim());
          if (id != null && seen.add(id)) {
            result.add(
              _ClusterValveOption(
                componentId: id,
                label: comp.displayName.isEmpty ? 'Valve $id' : comp.displayName,
                deviceName: devName,
              ),
            );
          }
        }
      }
    }
    return result;
  }

  List<_ClusterSensorOption> _collectClusterSensors(
    List<CustomerDeviceSummary> clusterDevices,
    CustomerDeviceComponent? fallbackSensor,
  ) {
    final seen = <String>{};
    final result = <_ClusterSensorOption>[];
    for (final dev in clusterDevices) {
      final devName = dev.displayName.isEmpty ? dev.espId : dev.displayName;
      for (final sensor in dev.sensors) {
        final id = sensor.componentId.trim();
        if (id.isNotEmpty && seen.add(id)) {
          result.add(
            _ClusterSensorOption(
              componentId: id,
              label: sensor.name.isEmpty ? 'Sensor $id' : sensor.name,
              deviceName: devName,
            ),
          );
        }
      }
      for (final comp in dev.componentDetails) {
        if (comp.type.trim().toUpperCase() == 'SENSOR') {
          final id = comp.componentId.trim();
          if (id.isNotEmpty && seen.add(id)) {
            result.add(
              _ClusterSensorOption(
                componentId: id,
                label: comp.displayName.isEmpty ? 'Sensor $id' : comp.displayName,
                deviceName: devName,
              ),
            );
          }
        }
      }
    }
    if (fallbackSensor != null &&
        fallbackSensor.componentId.trim().isNotEmpty &&
        seen.add(fallbackSensor.componentId.trim())) {
      result.add(
        _ClusterSensorOption(
          componentId: fallbackSensor.componentId.trim(),
          label: fallbackSensor.displayName.isEmpty
              ? 'Sensor ${fallbackSensor.gpioPin}'
              : fallbackSensor.displayName,
          deviceName: widget.device.displayName,
        ),
      );
    }
    return result;
  }

  Future<void> _submit({
    required MotorSettingController controller,
    required String effectiveMode,
  }) async {
    final formState = _formKey.currentState;
    if (formState == null || !formState.validate()) {
      return;
    }

    String? error;
    if (effectiveMode == 'VALVE_INTERLOCK') {
      final onDelaySecs = int.tryParse(_onDelayController.text.trim()) ?? 5;
      final offLeadSecs = int.tryParse(_offLeadController.text.trim()) ?? 5;
      error = await controller.submitInterlock(
        valveIds: _selectedValveIds.toList(),
        onDelaySecs: onDelaySecs,
        offLeadSecs: offLeadSecs,
      );
    } else {
      final min = int.parse(_minController.text.trim());
      final max = int.parse(_maxController.text.trim());
      error = await controller.submit(
        min: min,
        max: max,
        sensorId: _selectedSensorId,
      );
    }

    if (!mounted) {
      return;
    }

    if (error == null) {
      showAppSnackBar(
        context,
        effectiveMode == 'VALVE_INTERLOCK'
            ? 'Motor interlock settings updated.'
            : 'Motor settings updated successfully.',
        status: AppSnackBarStatus.success,
      );
      Navigator.of(context).pop();
      return;
    }

    showAppSnackBar(
      context,
      error,
      status: AppSnackBarStatus.error,
    );
  }

  String? _validateRange(
    String? value, {
    required String label,
    required int min,
    required int max,
  }) {
    final normalized = value?.trim() ?? '';
    if (normalized.isEmpty) {
      return '$label is required.';
    }
    final parsed = int.tryParse(normalized);
    if (parsed == null) {
      return '$label must be an integer.';
    }
    if (parsed < min || parsed > max) {
      return '$label must be between $min and $max.';
    }
    return null;
  }

  String _formatGpioValue(CustomerDeviceComponent? component) {
    if (component == null) {
      return '-';
    }
    return component.gpioPin.toString();
  }

  String _formatLastSyncedAt(String raw) {
    final value = raw.trim();
    if (value.isEmpty || value.toLowerCase() == 'null') {
      return '-';
    }
    return AppDateTimeFormatter.formatString(value);
  }

  String? _validateMin(String? value) {
    return _validateNumber(value, label: 'Min', compareWithMax: true);
  }

  String? _validateMax(String? value) {
    return _validateNumber(value, label: 'Max', compareWithMin: true);
  }

  String? _validateNumber(
    String? value, {
    required String label,
    bool compareWithMin = false,
    bool compareWithMax = false,
  }) {
    final normalized = value?.trim() ?? '';
    if (normalized.isEmpty) {
      return '$label is required.';
    }
    final parsed = int.tryParse(normalized);
    if (parsed == null) {
      return '$label must be an integer.';
    }
    if (parsed == 0) {
      return '$label cannot be 0.';
    }

    final min = int.tryParse(_minController.text.trim());
    final max = int.tryParse(_maxController.text.trim());

    if (compareWithMax && max != null && parsed > max) {
      return 'Min cannot be greater than max.';
    }
    if (compareWithMin && min != null && parsed < min) {
      return 'Max must be greater than or equal to min.';
    }

    return null;
  }

  InputDecoration _inputDecoration({
    required String labelText,
    required String hintText,
  }) {
    return InputDecoration(
      labelText: labelText,
      hintText: hintText,
      filled: true,
      isDense: true,
      fillColor: AppColors.white,
      labelStyle: const TextStyle(color: AppColors.greyText),
      hintStyle: const TextStyle(color: AppColors.lightGreyText),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.lightGreyText),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.lightGreyText),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: AppColors.primaryTeal, width: 1.4),
      ),
    );
  }
}

class _ReadOnlyDetailRow extends StatelessWidget {
  const _ReadOnlyDetailRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.lightGreyText),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                color: AppColors.greyText,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          Text(
            value,
            style: const TextStyle(
              color: AppColors.darkText,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}
