import { create } from 'zustand';
import { FamilyPatientLink } from '../types/models.types';
import { familyApi } from '../api/services.api';

interface FamilyState {
  patients: FamilyPatientLink[];
  selectedPatientId: string | null;
  loading: boolean;
  loadFamily: () => Promise<void>;
  selectPatient: (patientId: string) => void;
}

export const useFamilyStore = create<FamilyState>((set, get) => ({
  patients: [],
  selectedPatientId: null,
  loading: false,

  loadFamily: async () => {
    set({ loading: true });
    try {
      const { patients } = await familyApi.listMembers();
      const currentSelected = get().selectedPatientId;
      const stillExists = patients.some((p) => p.patient._id === currentSelected);
      set({
        patients,
        selectedPatientId: stillExists
          ? currentSelected
          : patients[0]?.patient._id ?? null,
        loading: false,
      });
    } catch {
      set({ loading: false });
    }
  },

  selectPatient: (patientId) => set({ selectedPatientId: patientId }),
}));
