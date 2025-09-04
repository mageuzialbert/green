const fs = require('fs');

// Fix duplicate return statements
function fixDuplicateReturns() {
  console.log('🔧 Fixing duplicate return statements...');
  
  // Fix auth.ts
  let authContent = fs.readFileSync('src/server/routes/auth.ts', 'utf8');
  authContent = authContent.replace(/return return return /g, 'return ');
  authContent = authContent.replace(/return return /g, 'return ');
  fs.writeFileSync('src/server/routes/auth.ts', authContent);
  console.log('✅ Fixed auth.ts');
  
  // Fix facilities.ts
  let facilitiesContent = fs.readFileSync('src/server/routes/facilities.ts', 'utf8');
  facilitiesContent = facilitiesContent.replace(/return return /g, 'return ');
  fs.writeFileSync('src/server/routes/facilities.ts', facilitiesContent);
  console.log('✅ Fixed facilities.ts');
  
  // Fix payments.ts
  let paymentsContent = fs.readFileSync('src/server/routes/payments.ts', 'utf8');
  paymentsContent = paymentsContent.replace(/return return /g, 'return ');
  fs.writeFileSync('src/server/routes/payments.ts', paymentsContent);
  console.log('✅ Fixed payments.ts');
  
  // Fix solar-systems.ts
  let solarContent = fs.readFileSync('src/server/routes/solar-systems.ts', 'utf8');
  solarContent = solarContent.replace(/return return /g, 'return ');
  fs.writeFileSync('src/server/routes/solar-systems.ts', solarContent);
  console.log('✅ Fixed solar-systems.ts');
  
  console.log('🎉 Duplicate returns fixed!');
}

fixDuplicateReturns();
