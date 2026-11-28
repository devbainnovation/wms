class CustomerDeviceComponent {
  const CustomerDeviceComponent({
    required this.componentId,
    required this.displayName,
    required this.installedArea,
    required this.type,
    required this.gpioPin,
    this.interfaceType = '',
    this.currentState = '',
    this.stateChangedAt,
    this.active = false,
  });

  final String componentId;
  final String displayName;
  final String installedArea;
  final String type;
  final int gpioPin;
  final String interfaceType;
  final String currentState;
  final DateTime? stateChangedAt;
  final bool active;

  bool get isStale => currentState.trim().toUpperCase() == 'STALE';
}

class CustomerSensorSummary {
  const CustomerSensorSummary({
    required this.componentId,
    required this.name,
    this.interfaceType = '',
    this.currentLevel,
    this.updatedAt = '',
  });

  final String componentId;
  final String name;
  final String interfaceType;
  final double? currentLevel;
  final String updatedAt;

  factory CustomerSensorSummary.fromJson(Map<String, dynamic> json) {
    return CustomerSensorSummary(
      componentId: _readTextFromJson(json, const ['componentId', 'id']),
      name: _readTextFromJson(json, const ['name', 'displayName']),
      interfaceType: _readTextFromJson(json, const ['interfaceType']),
      currentLevel: (json['currentLevel'] as num?)?.toDouble(),
      updatedAt: _readTextFromJson(json, const ['updatedAt', 'levelUpdatedAt']),
    );
  }
}

class CustomerMotorSummary {
  const CustomerMotorSummary({
    required this.componentId,
    required this.name,
    required this.status,
    required this.mode,
    required this.installedArea,
    required this.startedAt,
    required this.estimatedOffAt,
    required this.lastOffAt,
    this.interfaceType = '',
  });

  final String componentId;
  final String name;
  final String status;
  final String mode;
  final String installedArea;
  final String startedAt;
  final String estimatedOffAt;
  final String lastOffAt;
  final String interfaceType;

  bool get isOn => status.trim().toUpperCase() == 'ON';
  bool get isStale => status.trim().toUpperCase() == 'STALE';

  factory CustomerMotorSummary.fromJson(Map<String, dynamic> json) {
    return CustomerMotorSummary(
      componentId: _readTextFromJson(json, const ['componentId', 'id']),
      name: _readTextFromJson(json, const ['name', 'displayName']),
      status: _readTextFromJson(json, const ['status']),
      mode: _readTextFromJson(json, const ['mode']),
      installedArea: _readTextFromJson(json, const ['installedArea']),
      startedAt: _readTextFromJson(json, const ['startedAt']),
      estimatedOffAt: _readTextFromJson(json, const ['estimatedOffAt']),
      lastOffAt: _readTextFromJson(json, const ['lastOffAt']),
      interfaceType: _readTextFromJson(json, const ['interfaceType']),
    );
  }
}

class CustomerValveSummary {
  const CustomerValveSummary({
    required this.componentId,
    required this.name,
    required this.status,
    required this.mode,
    required this.installedArea,
    required this.startedAt,
    required this.estimatedOffAt,
    required this.onTime,
    required this.offTime,
    this.interfaceType = '',
  });

  final String componentId;
  final String name;
  final String status;
  final String mode;
  final String installedArea;
  final String startedAt;
  final String estimatedOffAt;
  final String onTime;
  final String offTime;
  final String interfaceType;

  bool get isOn => status.trim().toUpperCase() == 'ON';
  bool get isStale => status.trim().toUpperCase() == 'STALE';

  factory CustomerValveSummary.fromJson(Map<String, dynamic> json) {
    final startedAt = _readTextFromJson(json, const ['startedAt']);
    final estimatedOffAt = _readTextFromJson(json, const ['estimatedOffAt']);
    final onTime = _readValveTimerText(json, const [
      'onTime',
      'onAt',
      'startTime',
      'scheduledOnTime',
      'scheduledOnAt',
      'scheduleStartTime',
      'timerOnTime',
      'timerOnAt',
      'valveOnTime',
    ], fallback: startedAt);
    final offTime = _readValveTimerText(json, const [
      'offTime',
      'offAt',
      'endTime',
      'scheduledOffTime',
      'scheduledOffAt',
      'scheduleEndTime',
      'timerOffTime',
      'timerOffAt',
      'valveOffTime',
    ], fallback: estimatedOffAt);

    return CustomerValveSummary(
      componentId: _readTextFromJson(json, const ['componentId', 'id']),
      name: _readTextFromJson(json, const ['name', 'displayName']),
      status: _readTextFromJson(json, const ['status']),
      mode: _readTextFromJson(json, const ['mode']),
      installedArea: _readTextFromJson(json, const ['installedArea']),
      startedAt: startedAt,
      estimatedOffAt: estimatedOffAt,
      onTime: onTime,
      offTime: offTime,
      interfaceType: _readTextFromJson(json, const ['interfaceType']),
    );
  }
}

class CustomerScheduleTime {
  const CustomerScheduleTime({
    required this.hour,
    required this.minute,
    this.second = 0,
    this.nano = 0,
  });

  final int hour;
  final int minute;
  final int second;
  final int nano;

  factory CustomerScheduleTime.fromValue(dynamic value) {
    if (value is Map<String, dynamic>) {
      return CustomerScheduleTime.fromJson(value);
    }
    if (value is String) {
      return CustomerScheduleTime.fromFormattedString(value);
    }
    return const CustomerScheduleTime(hour: 0, minute: 0);
  }

  factory CustomerScheduleTime.fromFormattedString(String value) {
    final match = RegExp(
      r'^\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*$',
    ).firstMatch(value);
    if (match == null) {
      return const CustomerScheduleTime(hour: 0, minute: 0);
    }

    return CustomerScheduleTime(
      hour: int.tryParse(match.group(1) ?? '') ?? 0,
      minute: int.tryParse(match.group(2) ?? '') ?? 0,
      second: int.tryParse(match.group(3) ?? '') ?? 0,
    );
  }

  factory CustomerScheduleTime.fromJson(Map<String, dynamic> json) {
    return CustomerScheduleTime(
      hour: (json['hour'] as num?)?.toInt() ?? 0,
      minute: (json['minute'] as num?)?.toInt() ?? 0,
      second: (json['second'] as num?)?.toInt() ?? 0,
      nano: (json['nano'] as num?)?.toInt() ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {'hour': hour, 'minute': minute, 'second': second, 'nano': nano};
  }

  String toFormattedString() {
    final normalizedHour = hour.clamp(0, 23);
    final normalizedMinute = minute.clamp(0, 59);
    return '${normalizedHour.toString().padLeft(2, '0')}:${normalizedMinute.toString().padLeft(2, '0')}';
  }
}

class CustomerComponentScheduleRequest {
  const CustomerComponentScheduleRequest({
    required this.days,
    required this.startTime,
    required this.endTime,
    required this.durationMins,
    required this.enabled,
    required this.scheduleType,
    this.startDate,
    this.endDate,
    this.intervalDays,
  });

  final List<int> days;
  final CustomerScheduleTime startTime;
  final CustomerScheduleTime endTime;
  final int durationMins;
  final bool enabled;
  final String scheduleType; // WEEKLY, INTERVAL
  final String? startDate;
  final String? endDate;
  final int? intervalDays;

  Map<String, dynamic> toJson() {
    final data = <String, dynamic>{
      'days': days,
      'startTime': startTime.toFormattedString(),
      'endTime': endTime.toFormattedString(),
      'durationMins': durationMins,
      'enabled': enabled,
      'scheduleType': scheduleType,
    };

    if (scheduleType == 'INTERVAL') {
      data['startDate'] = startDate;
      data['endDate'] = endDate;
      data['intervalDays'] = intervalDays;
    }

    return data;
  }
}

class CustomerComponentSchedule {
  const CustomerComponentSchedule({
    required this.scheduleId,
    required this.days,
    required this.startTime,
    required this.endTime,
    required this.durationMins,
    required this.enabled,
    required this.scheduleType,
    this.startDate,
    this.endDate,
    this.intervalDays,
  });

  final String scheduleId;
  final List<int> days;
  final CustomerScheduleTime startTime;
  final CustomerScheduleTime endTime;
  final int durationMins;
  final bool enabled;
  final String scheduleType;
  final String? startDate;
  final String? endDate;
  final int? intervalDays;

  factory CustomerComponentSchedule.fromJson(Map<String, dynamic> json) {
    final rawDays = json['days'];
    final days = rawDays is List
        ? rawDays
              .map((item) => _normalizeScheduleDay((item as num?)?.toInt()))
              .whereType<int>()
              .toList()
        : const <int>[];

    return CustomerComponentSchedule(
      scheduleId: (json['id'] ?? json['scheduleId'] ?? '').toString().trim(),
      days: days,
      startTime: CustomerScheduleTime.fromValue(json['startTime']),
      endTime: CustomerScheduleTime.fromValue(json['endTime']),
      durationMins: (json['durationMins'] as num?)?.toInt() ?? 0,
      enabled: (json['enabled'] ?? json['isEnabled']) != false,
      scheduleType: (json['scheduleType'] ?? 'WEEKLY').toString().toUpperCase(),
      startDate: json['startDate']?.toString(),
      endDate: json['endDate']?.toString(),
      intervalDays: (json['intervalDays'] as num?)?.toInt(),
    );
  }
}

class CustomerMotorSettings {
  const CustomerMotorSettings({
    required this.motorId,
    required this.sensorId,
    required this.minLevel,
    required this.maxLevel,
    required this.active,
    required this.syncStatus,
    required this.lastSyncedAt,
    this.mode = 'LEVEL',
    this.linkedValveIds = const <int>[],
    this.onDelaySecs = 5,
    this.offLeadSecs = 5,
  });

  final String motorId;
  final String sensorId;
  final int minLevel;
  final int maxLevel;
  final bool active;
  final String syncStatus;
  final String lastSyncedAt;
  final String mode;
  final List<int> linkedValveIds;
  final int onDelaySecs;
  final int offLeadSecs;

  bool get isInterlockMode => mode.trim().toUpperCase() == 'VALVE_INTERLOCK';

  factory CustomerMotorSettings.fromJson(Map<String, dynamic> json) {
    final rawValves = json['linkedValveIds'];
    final linkedValveIds = rawValves is List
        ? rawValves
              .map((item) => (item as num?)?.toInt())
              .whereType<int>()
              .toList()
        : const <int>[];

    return CustomerMotorSettings(
      motorId: (json['motorId'] ?? '').toString().trim(),
      sensorId: (json['sensorId'] ?? '').toString().trim(),
      minLevel: (json['minLevel'] as num?)?.toInt() ?? 0,
      maxLevel: (json['maxLevel'] as num?)?.toInt() ?? 0,
      active: json['active'] == true,
      syncStatus: (json['syncStatus'] ?? '').toString().trim(),
      lastSyncedAt: (json['lastSyncedAt'] ?? '').toString().trim(),
      mode: (json['mode'] ?? 'LEVEL').toString().trim().toUpperCase(),
      linkedValveIds: linkedValveIds,
      onDelaySecs: (json['onDelaySecs'] as num?)?.toInt() ?? 5,
      offLeadSecs: (json['offLeadSecs'] as num?)?.toInt() ?? 5,
    );
  }
}

class CustomerDeviceSummary {
  const CustomerDeviceSummary({
    required this.espId,
    required this.macAddress,
    required this.displayName,
    required this.fwVersion,
    required this.lastHeartbeat,
    required this.amcExpiry,
    required this.rechargeExpiry,
    required this.simCardNumber,
    required this.networkProvider,
    required this.planExpiry,
    required this.createdAt,
    required this.components,
    required this.componentDetails,
    required this.motor,
    required this.valves,
    required this.allValvesOff,
    required this.isActive,
    required this.isOnline,
    required this.batteryPercentage,
    this.nodeType = 'STANDALONE',
    this.parentEspId = '',
    this.parentDisplayName = '',
    this.signalRssi,
    this.signalSnr,
    this.sensors = const <CustomerSensorSummary>[],
  });

  final String espId;
  final String macAddress;
  final String displayName;
  final String fwVersion;
  final String lastHeartbeat;
  final String amcExpiry;
  final String rechargeExpiry;
  final String simCardNumber;
  final String networkProvider;
  final String planExpiry;
  final String createdAt;
  final List<String> components;
  final List<CustomerDeviceComponent> componentDetails;
  final CustomerMotorSummary? motor;
  final List<CustomerValveSummary> valves;
  final bool allValvesOff;
  final bool isActive;
  final bool isOnline;
  final double batteryPercentage;
  final String nodeType;
  final String parentEspId;
  final String parentDisplayName;
  final int? signalRssi;
  final double? signalSnr;
  final List<CustomerSensorSummary> sensors;

  bool get isMasterGateway =>
      nodeType.trim().toUpperCase() == 'MASTER_GATEWAY';
  bool get isLoRaNode => nodeType.trim().toUpperCase() == 'LORAWAN_NODE';

  CustomerDeviceSummary mergeWith(CustomerDeviceSummary other) {
    return CustomerDeviceSummary(
      espId: other.espId.trim().isNotEmpty ? other.espId : espId,
      macAddress: other.macAddress.trim().isNotEmpty
          ? other.macAddress
          : macAddress,
      displayName: other.displayName.trim().isNotEmpty
          ? other.displayName
          : displayName,
      fwVersion: other.fwVersion.trim().isNotEmpty
          ? other.fwVersion
          : fwVersion,
      lastHeartbeat: other.lastHeartbeat.trim().isNotEmpty
          ? other.lastHeartbeat
          : lastHeartbeat,
      amcExpiry: other.amcExpiry.trim().isNotEmpty
          ? other.amcExpiry
          : amcExpiry,
      rechargeExpiry: other.rechargeExpiry.trim().isNotEmpty
          ? other.rechargeExpiry
          : rechargeExpiry,
      simCardNumber: other.simCardNumber.trim().isNotEmpty
          ? other.simCardNumber
          : simCardNumber,
      networkProvider: other.networkProvider.trim().isNotEmpty
          ? other.networkProvider
          : networkProvider,
      planExpiry: other.planExpiry.trim().isNotEmpty
          ? other.planExpiry
          : planExpiry,
      createdAt: other.createdAt.trim().isNotEmpty
          ? other.createdAt
          : createdAt,
      components: other.components.isNotEmpty ? other.components : components,
      componentDetails: other.componentDetails.isNotEmpty
          ? other.componentDetails
          : componentDetails,
      motor: other.motor ?? motor,
      valves: other.valves.isNotEmpty ? other.valves : valves,
      allValvesOff: other.valves.isNotEmpty ? other.allValvesOff : allValvesOff,
      isActive: other.isActive,
      isOnline: other.isOnline,
      batteryPercentage:
          other.batteryPercentage != 0 ? other.batteryPercentage : batteryPercentage,
      nodeType: other.nodeType.trim().isNotEmpty && other.nodeType != 'STANDALONE'
          ? other.nodeType
          : nodeType,
      parentEspId: other.parentEspId.trim().isNotEmpty
          ? other.parentEspId
          : parentEspId,
      parentDisplayName: other.parentDisplayName.trim().isNotEmpty
          ? other.parentDisplayName
          : parentDisplayName,
      signalRssi: other.signalRssi ?? signalRssi,
      signalSnr: other.signalSnr ?? signalSnr,
      sensors: other.sensors.isNotEmpty ? other.sensors : sensors,
    );
  }

  factory CustomerDeviceSummary.fromJson(Map<String, dynamic> json) {
    String read(List<String> keys) {
      for (final key in keys) {
        final raw = json[key];
        if (raw == null) {
          continue;
        }
        final value = raw.toString().trim();
        if (value.isNotEmpty && value.toLowerCase() != 'null') {
          return value;
        }
      }
      return '';
    }

    bool readBool(List<String> keys) {
      for (final key in keys) {
        final value = json[key];
        if (value is bool) {
          return value;
        }
        if (value is String) {
          final normalized = value.trim().toLowerCase();
          if (normalized == 'true') {
            return true;
          }
          if (normalized == 'false') {
            return false;
          }
        }
      }
      return false;
    }

    String readFromMap(Map<String, dynamic> map, List<String> keys) {
      for (final key in keys) {
        final raw = map[key];
        if (raw == null) {
          continue;
        }
        final value = raw.toString().trim();
        if (value.isNotEmpty && value.toLowerCase() != 'null') {
          return value;
        }
      }
      return '';
    }

    List<CustomerDeviceComponent> readComponents() {
      final raw = json['components'];
      if (raw is! List) {
        return const <CustomerDeviceComponent>[];
      }
      return raw
          .map<CustomerDeviceComponent?>((item) {
            if (item is Map<String, dynamic>) {
              final name = readFromMap(item, const [
                'displayName',
                'name',
                'componentName',
              ]);
              final id = readFromMap(item, const [
                'componentId',
                'compId',
                'id',
              ]);
              final resolvedName = name.isNotEmpty ? name : id;
              if (resolvedName.isEmpty) {
                return null;
              }
              return CustomerDeviceComponent(
                componentId: id,
                displayName: resolvedName,
                installedArea: readFromMap(item, const ['installedArea']),
                type: readFromMap(item, const ['type']),
                gpioPin: (item['gpioPin'] as num?)?.toInt() ?? 0,
                interfaceType: readFromMap(item, const ['interfaceType']),
                currentState: readFromMap(item, const ['currentState', 'status']),
              );
            }
            final text = item.toString().trim();
            if (text.isEmpty) {
              return null;
            }
            return CustomerDeviceComponent(
              componentId: '',
              displayName: text,
              installedArea: '',
              type: '',
              gpioPin: 0,
            );
          })
          .whereType<CustomerDeviceComponent>()
          .toList();
    }

    CustomerMotorSummary? readMotor() {
      final raw = json['motor'];
      if (raw is Map<String, dynamic>) {
        return CustomerMotorSummary.fromJson(raw);
      }
      return null;
    }

    List<CustomerValveSummary> readValves() {
      final raw = json['valves'];
      if (raw is! List) {
        return const <CustomerValveSummary>[];
      }
      return raw
          .whereType<Map<String, dynamic>>()
          .map(CustomerValveSummary.fromJson)
          .toList();
    }

    List<CustomerSensorSummary> readSensors() {
      final raw = json['sensors'];
      if (raw is! List) {
        return const <CustomerSensorSummary>[];
      }
      return raw
          .whereType<Map<String, dynamic>>()
          .map(CustomerSensorSummary.fromJson)
          .toList();
    }

    final componentDetails = readComponents();
    final motor = readMotor();
    final valves = readValves();
    final sensors = readSensors();
    final hasExplicitMotorOrValves =
        json.containsKey('motor') || json.containsKey('valves');
    final resolvedIsActive = hasExplicitMotorOrValves
        ? (motor?.isOn ?? false)
        : readBool(const ['active', 'isActive']);

    final rawNodeType = read(const ['nodeType']).toUpperCase();

    return CustomerDeviceSummary(
      espId: read(const ['espId', 'id', 'deviceId']),
      macAddress: read(const ['macAddress']),
      displayName: read(const ['displayName', 'name', 'espId']),
      fwVersion: read(const ['fwVersion']),
      lastHeartbeat: read(const ['lastHeartbeat']),
      amcExpiry: read(const ['amcExpiry']),
      rechargeExpiry: read(const ['rechargeExpiry']),
      simCardNumber: read(const ['simCardNumber']),
      networkProvider: read(const ['networkProvider']),
      planExpiry: read(const ['planExpiry']),
      createdAt: read(const ['createdAt']),
      components: componentDetails
          .map((item) => item.displayName)
          .where((value) => value.trim().isNotEmpty)
          .toList(),
      componentDetails: componentDetails,
      motor: motor,
      valves: valves,
      allValvesOff:
          (json['allValvesOff'] as bool?) ??
          (valves.isEmpty ? true : !valves.any((item) => item.isOn)),
      isActive: resolvedIsActive,
      isOnline: readBool(const ['online', 'isOnline']),
      batteryPercentage: (json['batteryPercentage'] as num?)?.toDouble() ?? 0.0,
      nodeType: rawNodeType.isNotEmpty ? rawNodeType : 'STANDALONE',
      parentEspId: read(const ['parentEspId']),
      parentDisplayName: read(const ['parentDisplayName']),
      signalRssi: (json['signalRssi'] as num?)?.toInt(),
      signalSnr: (json['signalSnr'] as num?)?.toDouble(),
      sensors: sensors,
    );
  }
}

String _readTextFromJson(Map<String, dynamic> json, List<String> keys) {
  for (final key in keys) {
    final raw = json[key];
    if (raw == null) {
      continue;
    }
    final value = raw.toString().trim();
    if (value.isNotEmpty && value.toLowerCase() != 'null') {
      return value;
    }
  }
  return '';
}

String _readValveTimerText(
  Map<String, dynamic> json,
  List<String> keys, {
  required String fallback,
}) {
  final direct = _readTimerTextFromMap(json, keys);
  if (direct.isNotEmpty) {
    return direct;
  }

  for (final nestedKey in const [
    'schedule',
    'currentSchedule',
    'runningSchedule',
    'timer',
  ]) {
    final raw = json[nestedKey];
    if (raw is Map<String, dynamic>) {
      final nested = _readTimerTextFromMap(raw, keys);
      if (nested.isNotEmpty) {
        return nested;
      }
    }
  }

  return fallback;
}

String _readTimerTextFromMap(Map<String, dynamic> json, List<String> keys) {
  for (final key in keys) {
    final raw = json[key];
    final value = _timerValueToText(raw);
    if (value.isNotEmpty && value.toLowerCase() != 'null') {
      return value;
    }
  }
  return '';
}

String _timerValueToText(dynamic raw) {
  if (raw == null) {
    return '';
  }
  if (raw is Map<String, dynamic>) {
    return CustomerScheduleTime.fromJson(raw).toFormattedString();
  }
  final value = raw.toString().trim();
  if (value.isEmpty || value.toLowerCase() == 'null') {
    return '';
  }
  return value;
}

int? _normalizeScheduleDay(int? day) {
  if (day == null) {
    return null;
  }
  if (day == 0) {
    return 7;
  }
  if (day >= 1 && day <= 7) {
    return day;
  }
  return null;
}
