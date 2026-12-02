import { http } from './http.js';

// Client API — pianificazione. Le rotte corrispondono a config/routes.php del backend.
export const scheduleApi = {
  view() {
    return http.get('/schedule'); // { schedule, resource, schedule_resource, projects }
  },

  create(data) {
    return http.post('/schedule', data);
  },

  update(id, data) {
    return http.put(`/schedule/${id}`, data);
  },

  remove(id) {
    return http.delete(`/schedule/${id}`);
  },
};
