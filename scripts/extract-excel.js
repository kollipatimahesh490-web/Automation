const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

const workbook = xlsx.readFile(path.resolve(__dirname, '..', 'tests', 'Test Cases', 'Skillrok_TestCases.xlsx'));
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];
const json = xlsx.utils.sheet_to_json(sheet, { defval: '' });
fs.writeFileSync('extracted-tests.json', JSON.stringify(json, null, 2));
console.log('Wrote extracted-tests.json with', json.length, 'rows');
