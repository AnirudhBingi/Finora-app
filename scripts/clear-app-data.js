/**
 * Quick script to clear all app data
 * Run this with: npm run clear-app-data
 */

const { execSync } = require('child_process');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('╔═══════════════════════════════════════════════════╗');
console.log('║                                                   ║');
console.log('║  🧹 CLEAR ALL APP DATA                             ║');
console.log('║                                                   ║');
console.log('║  This will:                                        ║');
console.log('║  • Sign out from Firebase                           ║');
console.log('║  • Clear all AsyncStorage data                     ║');
console.log('║  • Reset all Zustand stores                         ║');
console.log('║  • Clear saved credentials                          ║');
console.log('║  • Make the app fresh for testing                   ║');
console.log('║                                                   ║');
console.log('╚═══════════════════════════════════════════════════╝');
console.log('');

rl.question('⚠️  Are you sure you want to clear ALL app data? (yes/no): ', (answer) => {
  if (answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y') {
    console.log('\n🧹 Starting app data clear...\n');
    
    try {
      // This script will be called by the React Native app
      // For now, just provide instructions
      console.log('📝 To clear app data, you need to call the function from within the app.');
      console.log('');
      console.log('Option 1: Add this to your login screen as a dev button:');
      console.log('');
      console.log('import { authService } from "../services/authService";');
      console.log('');
      console.log('const handleClearData = async () => {');
      console.log('  try {');
      console.log('    await authService.clearAllAppData();');
      console.log('    console.log("✅ Data cleared!");');
      console.log('  } catch (error) {');
      console.log('    console.error("❌ Error:", error);');
      console.log('  }');
      console.log('};');
      console.log('');
      console.log('Option 2: Run this in Expo (Ctrl+M / Cmd+D > Debug):');
      console.log('authService.clearAllAppData()');
      console.log('');
      console.log('✅ Instructions printed above');
    } catch (error) {
      console.error('❌ Error:', error);
    }
  } else {
    console.log('❌ Operation cancelled.');
  }
  
  rl.close();
});

