// MARO Platform - Auth Service Compatibility Layer
// Re-exports the new backend-integrated auth service with mock-compatible interface

"use client";

import { authService, useAuth } from "@/lib/auth/auth-service";
import type { UserSession } from "@/types";

// Re-export the new auth service as mockAuthService for backward compatibility
export const mockAuthService = authService;
export { useAuth };

// The auth service already has the same interface as the mock service
// No additional wrapper needed