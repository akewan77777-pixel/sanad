/**
 * Admin routes only the owner may open.
 *
 * Both navigations filter by this one list - the sidebar and the phone bar - so
 * a limited admin sees the same thing in both. It lives outside the client
 * component on purpose: a server layout cannot read a value out of a 'use client'
 * module, it only gets a reference to it.
 */
export const OWNER_ONLY = [
  '/admin/students',
  '/admin/announcements',
  '/admin/reports',
  '/admin/admins',
  '/admin/audit',
  '/admin/settings',
];
