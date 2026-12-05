/** Single export point for the patient-orders demo dataset. UI never imports here. */
export { patients, getPatient } from "./patients";
export { patientOrders, getPatientOrder } from "./patient-orders";
export { attachments, getAttachment, DEMO_ATTACHMENT_URL } from "./prescription-attachments";
export { patientNotifications } from "./notifications";

import { patients } from "./patients";
import { patientOrders } from "./patient-orders";
import { attachments } from "./prescription-attachments";
import { validatePatientOrderDataset } from "../utils/patient-order-validation";

export const patientOrderDataset = { orders: patientOrders, patients, attachments };
export const patientOrderDatasetErrors = validatePatientOrderDataset(patientOrderDataset);

if (patientOrderDatasetErrors.length > 0 && process.env.NODE_ENV !== "production") {
  console.warn("[MAROS pharmacist] patient-order demo dataset issues:", patientOrderDatasetErrors);
}
