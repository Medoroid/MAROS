const fs = require('fs');
const path = require('path');

function removeInstantFalse(dir) {
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      removeInstantFalse(fullPath);
    } else if (file.endsWith('.jsx') || file.endsWith('.tsx')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('export const instant = false')) {
        const newContent = content.replace(/export const instant = false;.*\n/, '');
        if (newContent !== content) {
          fs.writeFileSync(fullPath, newContent, 'utf8');
          console.log(`Removed instant=false from: ${fullPath}`);
        }
      }
    }
  }
}

const appDir = path.join(__dirname, 'app');
removeInstantFalse(appDir);
console.log('Done removing instant=false from all .jsx files');