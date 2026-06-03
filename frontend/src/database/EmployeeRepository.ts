import { Employee } from '../types/Employee';

export const EmployeeRepository = {
  saveEmployee: async (emp: Employee) => {
    console.log("[DB] Saving employee biometrics to SQLCipher DB: ", emp.employee_id);
    return true;
  },
  getEmployeeById: async (id: string): Promise<Employee | null> => {
    return null;
  }
};
