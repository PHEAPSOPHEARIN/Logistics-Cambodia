/// Override with `--dart-define=API_URL=http://192.168.1.10:3001/api/v1`.
/// The default is the host machine as seen from the Android emulator.
const apiUrl = String.fromEnvironment(
  'API_URL',
  defaultValue: 'http://10.0.2.2:3001/api/v1',
);
