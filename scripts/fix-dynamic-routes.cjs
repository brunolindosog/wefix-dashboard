const fs = require('fs');
const path = require('path');

function findRouteFiles(dir) {
  const results = [];
  const items = fs.readdirSync(dir);
  
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      results.push(...findRouteFiles(fullPath));
    } else if (item === 'route.ts') {
      results.push(fullPath);
    }
  }
  
  return results;
}

const apiDir = path.join(__dirname, '..', 'app', 'api');
const routeFiles = findRouteFiles(apiDir);

let fixed = 0;

for (const file of routeFiles) {
  const content = fs.readFileSync(file, 'utf8');
  
  if (!content.includes("export const dynamic")) {
    // Encontrar a última linha de import
    const lines = content.split('\n');
    let lastImportIndex = -1;
    
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith('import ') || lines[i].startsWith('import{')) {
        lastImportIndex = i;
      }
    }
    
    if (lastImportIndex >= 0) {
      // Inserir depois dos imports
      lines.splice(lastImportIndex + 1, 0, '', "export const dynamic = 'force-dynamic';");
      fs.writeFileSync(file, lines.join('\n'));
      console.log(`✅ Fixed: ${file}`);
      fixed++;
    }
  }
}

console.log(`\n✅ Total fixed: ${fixed} files`);
