export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: "/auth/register",
    LOGIN: "/auth/login",
    ME: "/auth/me",
  },

  EVENTS: {
    LIST: "/events",
    MINE: "/events/mine",
    CREATE: "/events",
    DETAIL: (id: string) => `/events/${id}`,
    ATTENDEES: (id: string) => `/events/${id}/attendees`,
    UPDATE: (id: string) => `/events/${id}`,
    DELETE: (id: string) => `/events/${id}`,
    PUBLISH: (id: string) => `/events/${id}/publish`,
    CANCEL: (id: string) => `/events/${id}/cancel`,
  },

  BOOKINGS: {
    CREATE: (eventId: string) => `/events/${eventId}/bookings`,
    MINE: "/bookings/mine",
    CANCEL: (id: string) => `/bookings/${id}/cancel`,
  },

  DASHBOARD: {
    ORGANIZER: "/dashboard/organizer",
    ATTENDEE: "/dashboard/attendee",
  },
} as const;
