export function generateStudentId(departmentCode: string, year: number, sequence: number): string {
  const seq = sequence.toString().padStart(4, '0');
  return `${departmentCode}${year}${seq}`;
}

export function generateTeacherId(departmentCode: string, sequence: number): string {
  const seq = sequence.toString().padStart(3, '0');
  return `TCH${departmentCode}${seq}`;
}

export function calculatePagination(page: number, limit: number) {
  const skip = (page - 1) * limit;
  return { skip, take: limit };
}

export function calculateAttendanceScore(
  presenceDuration: number,
  faceScore: number,
  tabScore: number,
  interactionScore: number
): number {
  return (presenceDuration * 0.4) + (faceScore * 0.3) + (tabScore * 0.2) + (interactionScore * 0.1);
}

export function isPresent(finalScore: number): boolean {
  return finalScore >= 50;
}

export function sanitizeFilename(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function generateJoinCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
