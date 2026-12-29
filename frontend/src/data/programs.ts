export type Program = { name: string; short: string; color: string; source: string | null; description: string; tasks: string[]; custom?: boolean }

export const PROGRAMS: Program[] = [
  { name: 'GSoC 2026', short: 'G', color: 'violet', source: 'https://summerofcode.withgoogle.com/', description: 'A guided path from first contribution to a strong proposal.', tasks: ['Pick an organization and read its contribution guide', 'Make a meaningful contribution before submitting a proposal', 'Draft your proposal and request early feedback'] },
  { name: 'LFX Mentorship', short: 'LFX', color: 'orange', source: 'https://www.linuxfoundation.org/about/mentorship-programs/', description: 'Find active Linux Foundation mentorships and prepare your application.', tasks: ['Review open mentorship terms and project prerequisites', 'Complete the required project-specific tasks', 'Save the application link and key deadlines'] },
  { name: 'Outreachy', short: 'O', color: 'green', source: 'https://www.outreachy.org/apply/', description: 'Track the Outreachy application stages and your contribution log.', tasks: ['Choose a participating community and project', 'Submit an initial contribution during the contribution period', 'Keep a private log of contributions and feedback'] },
  { name: 'Google Season of Docs', short: 'GSD', color: 'blue', source: 'https://developers.google.com/season-of-docs', description: 'Find technical writing projects with open-source organizations.', tasks: ['Review the program guide and organization projects', 'Confirm writing, tooling, and community prerequisites', 'Prepare a project proposal and communication plan'] },
  { name: 'MLH Fellowship', short: 'MLH', color: 'violet', source: 'https://fellowship.mlh.io/', description: 'Build open-source software in a structured remote fellowship.', tasks: ['Choose a fellowship track and review eligibility', 'Prepare a portfolio and application materials', 'Practice collaborative, mentor-led delivery'] },
  { name: 'Hacktoberfest', short: 'H', color: 'orange', source: 'https://hacktoberfest.com/', description: 'Discover community events and contribution opportunities each October.', tasks: ['Find participating projects and contribution rules', 'Make thoughtful, maintainer-friendly contributions', 'Keep links to accepted work and feedback'] },
  { name: 'Rails Girls Summer of Code', short: 'RG', color: 'green', source: 'https://railsgirlssummerofcode.org/', description: 'A supported team-based path into open-source contribution.', tasks: ['Review the program format and team requirements', 'Choose a project and find a mentor or coach', 'Plan a sustainable contribution schedule'] },
  { name: 'General contribution', short: 'G', color: 'blue', source: null, description: 'A flexible workspace for any open-source contribution journey.', tasks: ['Find a repository that matches your interests', 'Make a small first contribution', 'Keep notes and links ready for your next step'] },
]

const CUSTOM_KEY = 'repolens-custom-programs'
const CHECKLIST_KEY = 'repolens-checklists'

function readJson<T>(key: string, fallback: T): T {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null')
    return value ?? fallback
  } catch {
    return fallback
  }
}

// Custom paths and checklist ticks are kept in this browser only; the API stores
// just the selected program name.
export const loadCustomPrograms = (): Program[] => readJson<Program[]>(CUSTOM_KEY, []).filter((item) => item && typeof item.name === 'string').map((item) => ({ ...item, custom: true }))
export const saveCustomPrograms = (items: Program[]) => localStorage.setItem(CUSTOM_KEY, JSON.stringify(items))
export const loadChecklists = (): Record<string, number[]> => readJson<Record<string, number[]>>(CHECKLIST_KEY, {})
export const saveChecklists = (value: Record<string, number[]>) => localStorage.setItem(CHECKLIST_KEY, JSON.stringify(value))
export const clearLocalWorkspaceData = () => { localStorage.removeItem(CUSTOM_KEY); localStorage.removeItem(CHECKLIST_KEY) }
