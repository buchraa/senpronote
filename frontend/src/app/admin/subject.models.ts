export type SubjectDto = {
    id: number;
    name: string;
    code: string;
    coefficient?: number | null;
    schoolYear?: { id: number; label?: string };
    createdAt?: string;
    updatedAt?: string;
};

export type CreateSubjectDto = {
    name: string;
    code: string;
    coefficient?: number;
    schoolYearId: number;
};

export type UpdateSubjectDto = {
    name?: string;code: string;
    coefficient?: number;
};
