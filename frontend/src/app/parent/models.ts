export interface CreatePublicEnrollmentDto {
  parent: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
  };
  children: Array<{
    firstName: string;
    lastName: string;
    birthDate: string;
    targetLevel: string;
    targetCode: string;
    notes?: string;
  }>;
}
