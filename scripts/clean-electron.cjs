const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const projectRoot = path.resolve(__dirname, '..');
const buildDirs = ['build_electron', 'build_electron_portable', 'build_electron_portable2'];

function removeDir(dir) {
  if (!fs.existsSync(dir)) return;
  try {
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(`Removed ${dir}`);
  } catch (error) {
    console.warn(`Unable to remove ${dir}:`, error.message);
  }
}

function killProcessByName(name) {
  try {
    execSync(`taskkill /F /IM ${name} 2>NUL`, { stdio: 'ignore' });
    console.log(`Killed process ${name}`);
  } catch (error) {
    // ignore if not running
  }
}

killProcessByName('FincaControl.exe');
killProcessByName('electron.exe');
killProcessByName('app-builder.exe');

buildDirs.forEach((dir) => removeDir(path.join(projectRoot, dir)));
console.log('Electron cleanup complete.');
