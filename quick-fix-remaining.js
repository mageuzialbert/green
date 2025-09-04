const fs = require('fs');

// Quick fix for remaining critical TypeScript errors
function quickFixRemaining() {
  console.log('🔧 Fixing remaining critical errors...');
  
  // Fix carbon-credits.ts - replace _userId with userId
  let carbonContent = fs.readFileSync('src/server/routes/carbon-credits.ts', 'utf8');
  carbonContent = carbonContent.replace(/const _userId = \(req as any\)\.user\.id;/g, 'const userId = (req as any).user.id;');
  fs.writeFileSync('src/server/routes/carbon-credits.ts', carbonContent);
  console.log('✅ Fixed carbon-credits.ts');
  
  // Fix maintenance.ts - replace _userId with userId
  let maintenanceContent = fs.readFileSync('src/server/routes/maintenance.ts', 'utf8');
  maintenanceContent = maintenanceContent.replace(/const _userId = \(req as any\)\.user\.id;/g, 'const userId = (req as any).user.id;');
  fs.writeFileSync('src/server/routes/maintenance.ts', maintenanceContent);
  console.log('✅ Fixed maintenance.ts');
  
  // Fix solar-systems.ts - fix facility_id property access
  let solarContent = fs.readFileSync('src/server/routes/solar-systems.ts', 'utf8');
  solarContent = solarContent.replace(/solarSystem\.facility_id/g, 'solarSystem?.facility_id || id');
  fs.writeFileSync('src/server/routes/solar-systems.ts', solarContent);
  console.log('✅ Fixed solar-systems.ts');
  
  console.log('🎉 Remaining critical errors fixed!');
}

quickFixRemaining();
