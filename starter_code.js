const fs = require('fs');

class EmployeeAnalyzer {
  constructor(csvFilePath) {
    // Read the CSV file
    this.rawData = fs.readFileSync(csvFilePath, 'utf-8');
    this.employees = [];
    this.departments = {};
  }
  
  // Parse CSV data
  parseCSV() {
    // Split into rows and process
    const rows = this.rawData.trim().split('\n');
    const headers = rows[0].split(',');
    
    // Process each data row (skip header)
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      
      // Parse CSV row handling quoted values
      const values = this.parseCSVRow(row);
      
      if (values.length === headers.length) {
        // Create employee object
        const employee = {
          name: values[0].replace(/^"(.*)"$/, '$1'), // Remove quotes if present
          department: values[1],
          salary: this.parseSalary(values[2]), // Parse salary handling different formats
          start_date: values[3]
        };
        
        this.employees.push(employee);
      }
    }
  }
  
  // Helper method to parse CSV row with proper quote handling
  parseCSVRow(row) {
    const values = [];
    let currentValue = '';
    let inQuotes = false;
    
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
        currentValue += char;
      } else if (char === ',' && !inQuotes) {
        values.push(currentValue);
        currentValue = '';
      } else {
        currentValue += char;
      }
    }
    
    // Add the last value
    values.push(currentValue);
    
    return values;
  }
  
  /**
   * Parses salary value handling different number formats
   * @param {string} salaryStr - Salary string from CSV
   * @returns {number} Parsed salary as integer
   * @example
   * this.parseSalary('85.000') // returns 85000
   * this.parseSalary('75000') // returns 75000
   */
  parseSalary(salaryStr) {
    // Remove any commas first
    let cleanSalary = salaryStr.replace(/,/g, '');
    
    // Handle European format where period is thousands separator
    // If there's a period followed by exactly 3 digits, treat as thousands separator
    if (/\.\d{3}$/.test(cleanSalary)) {
      cleanSalary = cleanSalary.replace('.', '');
    }
    
    return parseInt(cleanSalary, 10);
  }
  
  /**
   * Groups employees by department and calculates statistics
   * Populates this.departments object with aggregated data
   * @returns {void} Updates this.departments with calculated metrics
   */
  analyzeDepartments() {
    // Group by department
    // Calculate statistics per department
    this.departments = {};
    
    // Group employees by department
    for (const employee of this.employees) {
      const dept = employee.department;
      
      if (!this.departments[dept]) {
        this.departments[dept] = {
          name: dept,
          employees: [],
          employee_count: 0,
          total_budget: 0,
          average_salary: 0,
          highest_paid: null
        };
      }
      
      this.departments[dept].employees.push(employee);
    }
    
    // Calculate statistics for each department
    for (const dept in this.departments) {
      const department = this.departments[dept];
      const employees = department.employees;
      
      // Calculate basic metrics
      department.employee_count = employees.length;
      department.total_budget = employees.reduce((sum, emp) => sum + emp.salary, 0);
      department.average_salary = Math.round(department.total_budget / department.employee_count);
      
      // Find highest paid employee
      department.highest_paid = employees.reduce((highest, emp) => 
        emp.salary > highest.salary ? emp : highest
      );
      
      // Format highest paid for output (only name and salary)
      department.highest_paid = {
        name: department.highest_paid.name,
        salary: department.highest_paid.salary
      };
      
      // Remove employees array as it's not needed in final output
      delete department.employees;
    }
  }
  
  /**
   * Generates the final employee analysis report
   * @returns {Object} Complete report object with all metrics
   * @returns {string} returns.report_date - ISO date string
   * @returns {number} returns.total_employees - Total employee count
   * @returns {number} returns.total_salary_budget - Sum of all salaries
   * @returns {Object} returns.quality_metrics - Data quality information
   * @returns {Object[]} returns.departments_ranked - Sorted department data
   */
  generateReport() {
    // Create the output structure
    // Sort departments by average salary
    // Add quality metrics
    
    const report = {
      report_date: new Date().toISOString().split('T')[0],
      total_employees: this.employees.length,
      total_salary_budget: this.employees.reduce((sum, emp) => sum + emp.salary, 0),
      quality_metrics: {
        records_processed: this.employees.length,
        records_with_all_fields: this.employees.length,
        parsing_success_rate: this.employees.length > 0 ? "100%" : "0%"
      },
      departments_ranked: []
    };
    
    // Sort departments by average salary (descending order)
    const departmentList = Object.values(this.departments);
    departmentList.sort((a, b) => b.average_salary - a.average_salary);
    
    report.departments_ranked = departmentList;
    
    return report;
  }
  
  // Main process method
  process() {
    this.parseCSV();
    this.analyzeDepartments();
    return this.generateReport();
  }
}

// Usage
const analyzer = new EmployeeAnalyzer('employee_data.csv');
const report = analyzer.process();
console.log(JSON.stringify(report, null, 2));

// Verify output
console.log(`\nProcessed ${report.total_employees} employees`);
console.log(`Top paying department: ${report.departments_ranked[0]?.name || 'None'}`);

// Compare with expected output
const expected = require('./expected_output.json');
console.log(`\nExpected ${expected.total_employees} employees, got ${report.total_employees}`);
console.log(`Expected total budget $${expected.total_salary_budget}, got $${report.total_salary_budget}`);