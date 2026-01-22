export const validateRequired = (value: string): string | null =>
  value.trim() ? null : 'This field is required';

export const validateEmail = (value: string): string | null => {
  if (!value.trim()) return 'Email is required';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(value) ? null : 'Invalid email format';
};
