const fs = require('fs');

// Quick fix for the most critical TypeScript errors
function quickFix() {
  console.log('🔧 Applying quick fixes...');
  
  // Fix auth.ts - add missing return statements
  let authContent = fs.readFileSync('src/server/routes/auth.ts', 'utf8');
  
  // Fix refresh route
  authContent = authContent.replace(
    /res\.json\({[\s\S]*?success: true[\s\S]*?}\);/g,
    'return res.json({\n      success: true,\n      message: \'Token refreshed successfully\',\n    });'
  );
  
  // Fix verify-email route
  authContent = authContent.replace(
    /res\.json\({[\s\S]*?success: true[\s\S]*?}\);/g,
    'return res.json({\n      success: true,\n      message: \'Email verification sent\',\n    });'
  );
  
  fs.writeFileSync('src/server/routes/auth.ts', authContent);
  console.log('✅ Fixed auth.ts');
  
  // Fix facilities.ts - add missing return statements
  let facilitiesContent = fs.readFileSync('src/server/routes/facilities.ts', 'utf8');
  
  // Fix all res.json calls to have return statements
  facilitiesContent = facilitiesContent.replace(
    /(\s+)res\.json\(/g,
    '$1return res.json('
  );
  
  fs.writeFileSync('src/server/routes/facilities.ts', facilitiesContent);
  console.log('✅ Fixed facilities.ts');
  
  // Fix solar-systems.ts - add missing return statements
  let solarContent = fs.readFileSync('src/server/routes/solar-systems.ts', 'utf8');
  
  // Fix all res.json calls to have return statements
  solarContent = solarContent.replace(
    /(\s+)res\.json\(/g,
    '$1return res.json('
  );
  
  fs.writeFileSync('src/server/routes/solar-systems.ts', solarContent);
  console.log('✅ Fixed solar-systems.ts');
  
  // Fix payments.ts - add missing return statements
  let paymentsContent = fs.readFileSync('src/server/routes/payments.ts', 'utf8');
  
  // Fix all res.json calls to have return statements
  paymentsContent = paymentsContent.replace(
    /(\s+)res\.json\(/g,
    '$1return res.json('
  );
  
  fs.writeFileSync('src/server/routes/payments.ts', paymentsContent);
  console.log('✅ Fixed payments.ts');
  
  // Fix carbon-credits.ts - add missing return statements
  let carbonContent = fs.readFileSync('src/server/routes/carbon-credits.ts', 'utf8');
  
  // Fix all res.json calls to have return statements
  carbonContent = carbonContent.replace(
    /(\s+)res\.json\(/g,
    '$1return res.json('
  );
  
  // Fix unused userId variable
  carbonContent = carbonContent.replace(
    /const userId = \(req as any\)\.user\.id;/g,
    'const _userId = (req as any).user.id;'
  );
  
  fs.writeFileSync('src/server/routes/carbon-credits.ts', carbonContent);
  console.log('✅ Fixed carbon-credits.ts');
  
  // Fix maintenance.ts - add missing return statements
  let maintenanceContent = fs.readFileSync('src/server/routes/maintenance.ts', 'utf8');
  
  // Fix all res.json calls to have return statements
  maintenanceContent = maintenanceContent.replace(
    /(\s+)res\.json\(/g,
    '$1return res.json('
  );
  
  // Fix unused userId variable
  maintenanceContent = maintenanceContent.replace(
    /const userId = \(req as any\)\.user\.id;/g,
    'const _userId = (req as any).user.id;'
  );
  
  fs.writeFileSync('src/server/routes/maintenance.ts', maintenanceContent);
  console.log('✅ Fixed maintenance.ts');
  
  console.log('🎉 Quick fixes applied!');
}

quickFix();
