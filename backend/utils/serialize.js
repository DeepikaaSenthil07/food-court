export const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, collegeId: u.collegeId });
export const publicCollege = (c) => ({
  id: c._id, name: c.name, city: c.city, logo: c.logo, code: c.code,
  studentDomain: c.studentDomain, facultyDomain: c.facultyDomain,
  baseMinutes: c.baseMinutes, perItemMinutes: c.perItemMinutes, categories: c.categories,
});
