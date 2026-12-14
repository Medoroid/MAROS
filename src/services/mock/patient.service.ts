// MARO Platform - Patient Service Compatibility Layer
// Re-exports the new backend-integrated patient service with mock-compatible interface

"use client";

import { patientService } from "@/lib/services/patient";
import type { Medicine, MedicineFilters, Pharmacy, Address, SavedMedicine, SearchHistoryItem, Notification, Cart, CartItem, PatientOrder, OrderFilters } from "@/types";

// Re-export the new patient service as mockPatientService for backward compatibility
export const mockPatientService = patientService;

// The patient service already implements most of the same interface
// Some methods may have slightly different signatures - this is handled in the service itself