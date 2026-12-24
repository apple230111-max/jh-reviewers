// app.json 설정을 그대로 쓰고, 웹 미리보기(EXPO_PUBLIC_DEMO=1)에서만 화면 코드를 한 파일로 묶습니다.
module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_DEMO !== '1') return config;
  return {
    ...config,
    web: { ...config.web, output: 'single' },
    plugins: config.plugins.map((p) => (p === 'expo-router' ? ['expo-router', { asyncRoutes: false }] : p)),
  };
};
