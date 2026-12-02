import { http, triggerBlobDownload } from './http.js';

// Endpoint generico allegati (vedi FileController nel BE) — riusato da
// tutti i moduli con la stessa coppia reference/id_reference:
// client, project, quotation, task, issue, employee, timesheet.
export const filesApi = {
  list(reference, idReference) {
    return http.get('/files', { reference, id_reference: idReference });
  },

  // fileList: FileList del browser (es. da <input type="file" multiple> o drag&drop)
  upload(reference, idReference, fileList) {
    const formData = new FormData();
    formData.append('reference', reference);
    formData.append('id_reference', idReference);
    Array.from(fileList).forEach((file) => formData.append('files[]', file));
    return http.upload('/files', formData);
  },

  remove(id) {
    return http.delete(`/files/${id}`);
  },

  // Scarica il file e avvia il download nel browser (serve passare per
  // fetch+blob: l'header Authorization non si può allegare a un <a href>).
  async download(id) {
    const { blob, filename } = await http.download(`/files/${id}/download`);
    triggerBlobDownload(blob, filename);
  },
};
