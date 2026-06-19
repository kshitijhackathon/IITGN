import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Admin, getCurrentAdmin } from "@workspace/api-client-react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

interface AdminAuthContextType {
  isAuthenticated: boolean;
  admin: Admin | null;
  isLoading: boolean;
  login: (token: string, adminData: Admin) => void;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Configure custom-fetch to use our local storage token
    setAuthTokenGetter(() => localStorage.getItem("adminToken"));

    const verifyToken = async () => {
      const token = localStorage.getItem("adminToken");
      if (token) {
        try {
          const adminData = await getCurrentAdmin();
          setAdmin(adminData);
          setIsAuthenticated(true);
        } catch (error) {
          console.error("Token verification failed:", error);
          localStorage.removeItem("adminToken");
          setIsAuthenticated(false);
          setAdmin(null);
        }
      } else {
        setIsAuthenticated(false);
      }
      setIsLoading(false);
    };

    verifyToken();
  }, []);

  const login = (token: string, adminData: Admin) => {
    localStorage.setItem("adminToken", token);
    setAdmin(adminData);
    setIsAuthenticated(true);
  };

  const logout = () => {
    localStorage.removeItem("adminToken");
    setAdmin(null);
    setIsAuthenticated(false);
  };

  return (
    <AdminAuthContext.Provider value={{ isAuthenticated, admin, isLoading, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  }
  return context;
}
