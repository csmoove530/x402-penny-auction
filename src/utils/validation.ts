import { BadRequestError } from './errors';

export function validateRequired(value: any, fieldName: string): void {
  if (value === undefined || value === null || value === '') {
    throw new BadRequestError(`${fieldName} is required`);
  }
}

export function validateDate(value: any, fieldName: string): Date {
  const date = new Date(value);
  if (isNaN(date.getTime())) {
    throw new BadRequestError(`${fieldName} must be a valid date`);
  }
  return date;
}

export function validatePositiveInteger(value: any, fieldName: string): number {
  const num = parseInt(value, 10);
  if (isNaN(num) || num <= 0) {
    throw new BadRequestError(`${fieldName} must be a positive integer`);
  }
  return num;
}

export function validateEnum<T>(
  value: any,
  enumObj: Record<string, T>,
  fieldName: string
): T {
  const values = Object.values(enumObj);
  if (!values.includes(value)) {
    throw new BadRequestError(
      `${fieldName} must be one of: ${values.join(', ')}`
    );
  }
  return value as T;
}

export function validateUUID(value: any, fieldName: string): string {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(value)) {
    throw new BadRequestError(`${fieldName} must be a valid UUID`);
  }
  return value;
}
