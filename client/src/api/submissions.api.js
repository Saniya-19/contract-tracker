import api from './axios';

export const submissionsApi = {
  list: async (contractId, milestoneId) => {
    const { data } = await api.get(
      `/contracts/${contractId}/milestones/${milestoneId}/submissions`
    );
    return data;
  },

  addFile: async (contractId, milestoneId, { file, note, onUploadProgress }) => {
    const formData = new FormData();
    formData.append('file', file);
    if (note && note.trim()) {
      formData.append('note', note.trim());
    }

    const { data } = await api.post(
      `/contracts/${contractId}/milestones/${milestoneId}/submissions`,
      formData,
      {
        headers: { 'Content-Type': undefined },
        onUploadProgress,
      }
    );
    return data;
  },

  addLink: async (contractId, milestoneId, { linkUrl, note }) => {
    const payload = { linkUrl: linkUrl.trim() };
    if (note && note.trim()) {
      payload.note = note.trim();
    }
    const { data } = await api.post(
      `/contracts/${contractId}/milestones/${milestoneId}/submissions`,
      payload
    );
    return data;
  },

  remove: async (contractId, milestoneId, submissionId) => {
    const { data } = await api.delete(
      `/contracts/${contractId}/milestones/${milestoneId}/submissions/${submissionId}`
    );
    return data;
  },
};
