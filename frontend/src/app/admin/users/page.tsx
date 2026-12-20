"use client";

import React, { useEffect, useState } from "react";
import { UserPlus, AlertCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface UserRecord {
  id: number;
  email: string;
  full_name: string;
  role: string;
  status: string;
  is_active: boolean;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("INVESTIGATOR");

  const loadUsers = () => {
    apiFetch<UserRecord[]>("/api/admin/users")
      .then(setUsers)
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({ email, full_name: fullName, password, role }),
      });
      setEmail("");
      setFullName("");
      setPassword("");
      loadUsers();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create user");
    }
  };

  const setStatus = async (u: UserRecord, status: "ACTIVE" | "DEACTIVATED") => {
    await apiFetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    loadUsers();
  };

  return (
    <div>
      <PageHeader
        title="User & Role Management"
        description="Create investigator or admin accounts, assign roles, and manage account status."
      />

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      <Card className="mb-6">
        <CardHeader title="Create New User" />
        <form onSubmit={handleCreate} className="p-5 grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D5E0DA] text-sm"
          />
          <input
            type="text"
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D5E0DA] text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D5E0DA] text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D5E0DA] text-sm bg-white"
          >
            <option value="INVESTIGATOR">INVESTIGATOR</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#124E4A] text-white hover:bg-[#0D3B38] cursor-pointer"
          >
            <UserPlus className="w-4 h-4" /> Create
          </button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#DCE8E2] text-xs font-semibold text-[#526863] bg-[#F5F0E6]/50">
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE8E2] text-sm">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4 font-mono text-xs">{u.id}</td>
                <td className="py-3 px-4 font-medium">{u.full_name}</td>
                <td className="py-3 px-4 text-[#526863]">{u.email}</td>
                <td className="py-3 px-4">
                  <Badge variant={u.role === "ADMIN" ? "teal" : "sage"}>
                    {u.role}
                  </Badge>
                </td>
                <td className="py-3 px-4">
                  <Badge
                    variant={
                      u.status === "ACTIVE"
                        ? "teal"
                        : u.status === "PENDING"
                        ? "amber"
                        : "red"
                    }
                  >
                    {u.status}
                  </Badge>
                </td>
                <td className="py-3 px-4 space-x-3">
                  {u.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => setStatus(u, "ACTIVE")}
                      className="text-xs font-semibold text-[#124E4A] hover:underline cursor-pointer"
                    >
                      Approve
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setStatus(u, u.is_active ? "DEACTIVATED" : "ACTIVE")
                    }
                    className="text-xs font-medium text-[#526863] hover:text-[#124E4A] hover:underline cursor-pointer"
                  >
                    {u.is_active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
