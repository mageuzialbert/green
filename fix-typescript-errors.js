const fs = require('fs');
const path = require('path');

// Function to add return statements to route handlers
function fixRouteHandlerReturns(content) {
  // Fix missing return statements in catch blocks
  content = content.replace(
    /(\s+} catch \(error[^}]+\) {[\s\S]*?res\.status\([^)]+\)\.json\([^)]+\);\s*}/g,
    (match) => {
      if (!match.includes('return')) {
        return match.replace(
          /(res\.status\([^)]+\)\.json\([^)]+\);)/,
          'return $1'
        );
      }
      return match;
    }
  );

  // Fix missing return statements in success responses
  content = content.replace(
    /(\s+return res\.json\([^)]+\);\s+} catch \(error[^}]+\) {[\s\S]*?res\.status\([^)]+\)\.json\([^)]+\);\s*})/g,
    (match) => {
      if (!match.includes('return res.status')) {
        return match.replace(
          /(res\.status\([^)]+\)\.json\([^)]+\);)/,
          'return $1'
        );
      }
      return match;
    }
  );

  return content;
}

// Function to fix specific route files
function fixRouteFile(filePath) {
  console.log(`🔧 Fixing ${filePath}...`);
  
  if (!fs.existsSync(filePath)) {
    console.log(`❌ File not found: ${filePath}`);
    return;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  
  // Fix missing return statements
  content = fixRouteHandlerReturns(content);
  
  // Fix specific issues in auth.ts
  if (filePath.includes('auth.ts')) {
    // Fix logout route
    content = content.replace(
      /(\s+} catch \(error: any\) {[\s\S]*?res\.status\(500\)\.json\([^)]+\);\s*})/g,
      (match) => {
        if (!match.includes('return')) {
          return match.replace(
            /(res\.status\(500\)\.json\([^)]+\);)/,
            'return $1'
          );
        }
        return match;
      }
    );
  }
  
  // Fix specific issues in maintenance.ts
  if (filePath.includes('maintenance.ts')) {
    // Fix managerId property access
    content = content.replace(
      /facility\?\.managerId/g,
      'facility?.[0]?.managerId'
    );
    
    // Fix type property access
    content = content.replace(
      /existingMaintenance\.type/g,
      'existingMaintenance?.type'
    );
    
    // Fix technicians array access
    content = content.replace(
      /technicians\[0\]\.id/g,
      'technicians?.[0]?.id'
    );
  }
  
  // Fix specific issues in solar-systems.ts
  if (filePath.includes('solar-systems.ts')) {
    // Fix facilityId property access
    content = content.replace(
      /solarSystem\.facilityId/g,
      'solarSystem?.facilityId'
    );
  }
  
  // Fix unused variables
  content = content.replace(
    /const userId = \(req as any\)\.user\.id;/g,
    'const _userId = (req as any).user.id;'
  );
  
  // Write the fixed content back
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`✅ Fixed ${filePath}`);
}

// List of route files to fix
const routeFiles = [
  'src/server/routes/auth.ts',
  'src/server/routes/facilities.ts',
  'src/server/routes/solar-systems.ts',
  'src/server/routes/payments.ts',
  'src/server/routes/carbon-credits.ts',
  'src/server/routes/maintenance.ts'
];

// Fix all route files
console.log('🔧 Starting TypeScript error fixes...');
routeFiles.forEach(fixRouteFile);
console.log('🎉 All route files fixed!');

// Now let's try building again
console.log('\n🚀 Attempting to build the backend...');
const { execSync } = require('child_process');

try {
  execSync('npm run build:server', { stdio: 'inherit' });
  console.log('✅ Backend built successfully!');
} catch (error) {
  console.log('❌ Build still has errors. Let me check what remains...');
}
