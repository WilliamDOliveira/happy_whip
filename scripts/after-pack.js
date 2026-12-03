// Assinatura ad-hoc no macOS (sem certificado pago da Apple).
// Sem isso, o app nem abre em Macs com chip Apple (M1 em diante).
const { execFileSync } = require('child_process');
const path = require('path');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return;
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  console.log(`  • assinatura ad-hoc: ${app}`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
};
