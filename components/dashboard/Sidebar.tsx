"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Droplets,
  Package,
  TrendingUp,
  TrendingDown,
  Car,
  Menu,
  X,
  Shield,
  Globe,
  Settings,
  DollarSign,
  UserCheck,
  ClipboardList,
  Wallet,
  CreditCard,
} from "lucide-react";
import { isUnidadOtra } from "@/lib/types";
import { useState } from "react";

interface SidebarProps {
  activeUnidadId: number;
  isAdmin?: boolean;
  tipoUnidad?: string | null;
}


export function Sidebar({ activeUnidadId, isAdmin = false, tipoUnidad }: SidebarProps) {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") || "resumen";
  const [isOpen, setIsOpen] = useState(false);
  const esUnidadOtra = isUnidadOtra(tipoUnidad);

  const menuItems = [
    {
      id: "datos",
      label: "Datos de la Unidad",
      icon: Settings,
      description: "Modificar información",
    },
    {
      id: "resumen",
      label: "Resumen de Unidad",
      icon: LayoutDashboard,
      description: "Rentabilidad y métricas",
    },
    {
      id: "aceite",
      label: "Control de Aceite",
      icon: Droplets,
      description: "Semáforo y kilometraje",
    },
    {
      id: "ingresos",
      label: "Ingresos Diarios",
      icon: TrendingUp,
      description: "Registro de fletes y viajes",
    },
    {
      id: "otros-ingresos",
      label: "Otros Ingresos",
      icon: Wallet,
      description: "Ingresos adicionales",
    },
    {
      id: "otros-egresos",
      label: "Otros Egresos",
      icon: TrendingDown,
      description: "Gastos adicionales",
    },
    {
      id: "repuestos",
      label: "Piezas y Repuestos",
      icon: Package,
      description: "Repuestos y mano de obra",
    },
    {
      id: "reporte",
      label: "Reporte de Mantenimiento",
      icon: ClipboardList,
      description: "Piezas y cambios de aceite",
    },
  ];

  return (
    <>
      {/* Botón Mobile para abrir sidebar */}
      <button
        onClick={() => setIsOpen(true)}
        className="md:hidden fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-violet-600 text-white shadow-xl shadow-violet-500/30"
      >
        <Menu className="h-6 w-6" />
      </button>

      {/* Overlay Mobile */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar (Desktop + Mobile) */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-72 transform border-r border-white/10 bg-black/35 backdrop-blur-xl transition-transform duration-300 ease-in-out md:static md:translate-x-0
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="flex h-full flex-col">
          {/* Brand */}
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/30 ring-1 ring-violet-500/40">
                <Car className="h-5 w-5 text-violet-400" strokeWidth={1.5} />
              </div>
              <div>
                <h1 className="text-base font-bold text-white tracking-tight leading-none">
                  Gestión
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">Vehicular</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="md:hidden text-slate-400 hover:text-white"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Nav */}
          <nav className="flex-1 space-y-2 p-4">
            <Link
              href={`/?tab=general`}
              onClick={() => setIsOpen(false)}
              className={`
                group flex items-center gap-4 rounded-xl px-4 py-3 transition-all duration-200 mb-2
                ${
                  activeTab === "general"
                    ? "bg-emerald-500/15 ring-1 ring-emerald-500/30"
                    : "hover:bg-white/5"
                }
              `}
            >
              <div
                className={`
                  flex h-10 w-10 items-center justify-center rounded-lg transition-colors
                  ${
                    activeTab === "general"
                      ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                      : "bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-white"
                  }
                `}
              >
                <Globe className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <p
                  className={`text-sm font-medium ${
                    activeTab === "general" ? "text-emerald-300 font-bold" : "text-slate-300"
                  }`}
                >
                  Resumen General
                </p>
                <p className="text-xs text-slate-500">Todas las unidades</p>
              </div>
            </Link>

            {/* Compra de Dólares (Global / Todas las unidades) */}
            <Link
              href={`/?tab=dolares`}
              onClick={() => setIsOpen(false)}
              className={`
                group flex items-center gap-4 rounded-xl px-4 py-3 transition-all duration-200 mb-2
                ${
                  activeTab === "dolares"
                    ? "bg-yellow-500/15 ring-1 ring-yellow-500/30"
                    : "hover:bg-white/5"
                }
              `}
            >
              <div
                className={`
                  flex h-10 w-10 items-center justify-center rounded-lg transition-colors
                  ${
                    activeTab === "dolares"
                      ? "bg-yellow-500 text-slate-900 shadow-lg shadow-yellow-500/20 font-bold"
                      : "bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-white"
                  }
                `}
              >
                <DollarSign className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <p
                  className={`text-sm font-medium ${
                    activeTab === "dolares" ? "text-yellow-300 font-bold" : "text-slate-300"
                  }`}
                >
                  Compra de Dólares
                </p>
                <p className="text-xs text-slate-500">Todas las unidades</p>
              </div>
            </Link>

            {/* Chofer (Global / Rendimiento de Operadores) */}
            <Link
              href={`/?tab=chofer`}
              onClick={() => setIsOpen(false)}
              className={`
                group flex items-center gap-4 rounded-xl px-4 py-3 transition-all duration-200 mb-2
                ${
                  activeTab === "chofer"
                    ? "bg-indigo-500/15 ring-1 ring-indigo-500/30"
                    : "hover:bg-white/5"
                }
              `}
            >
              <div
                className={`
                  flex h-10 w-10 items-center justify-center rounded-lg transition-colors
                  ${
                    activeTab === "chofer"
                      ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 font-bold"
                      : "bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-white"
                  }
                `}
              >
                <UserCheck className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <p
                  className={`text-sm font-medium ${
                    activeTab === "chofer" ? "text-indigo-300 font-bold" : "text-slate-300"
                  }`}
                >
                  Chofer
                </p>
                <p className="text-xs text-slate-500">Rendimiento global</p>
              </div>
            </Link>

            {/* Financiamiento (Global / Piezas y egresos a crédito) */}
            <Link
              href={`/?tab=financiamiento`}
              onClick={() => setIsOpen(false)}
              className={`
                group flex items-center gap-4 rounded-xl px-4 py-3 transition-all duration-200 mb-2
                ${
                  activeTab === "financiamiento"
                    ? "bg-blue-500/15 ring-1 ring-blue-500/30"
                    : "hover:bg-white/5"
                }
              `}
            >
              <div
                className={`
                  flex h-10 w-10 items-center justify-center rounded-lg transition-colors
                  ${
                    activeTab === "financiamiento"
                      ? "bg-blue-500 text-white shadow-lg shadow-blue-500/20 font-bold"
                      : "bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-white"
                  }
                `}
              >
                <CreditCard className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <div>
                <p
                  className={`text-sm font-medium ${
                    activeTab === "financiamiento" ? "text-blue-300 font-bold" : "text-slate-300"
                  }`}
                >
                  Financiamiento
                </p>
                <p className="text-xs text-slate-500">Piezas y egresos a crédito</p>
              </div>
            </Link>

            <div className="h-px bg-white/10 my-2" />

            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <Link
                  key={item.id}
                  href={`/?unidad=${activeUnidadId}&tab=${item.id}`}
                  onClick={() => setIsOpen(false)}
                  className={`
                    group flex items-center gap-4 rounded-xl px-4 py-3 transition-all duration-200
                    ${
                      isActive
                        ? "bg-violet-500/15 ring-1 ring-violet-500/30"
                        : "hover:bg-white/5"
                    }
                  `}
                >
                  <div
                    className={`
                      flex h-10 w-10 items-center justify-center rounded-lg transition-colors
                      ${
                        isActive
                          ? "bg-violet-500 text-white shadow-lg shadow-violet-500/20"
                          : "bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-white"
                      }
                    `}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <p
                      className={`text-sm font-medium ${
                        isActive ? "text-violet-300 font-bold" : "text-slate-300"
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="text-xs text-slate-500">{item.description}</p>
                  </div>
                </Link>
              );
            })}

            {/* Compra de Dólares por Unidad: solo visible para unidades tipo "Otra" */}
            {esUnidadOtra && (
              <Link
                href={`/?unidad=${activeUnidadId}&tab=dolares-unidad`}
                onClick={() => setIsOpen(false)}
                className={`
                  group flex items-center gap-4 rounded-xl px-4 py-3 transition-all duration-200
                  ${
                    activeTab === "dolares-unidad"
                      ? "bg-yellow-500/15 ring-1 ring-yellow-500/30"
                      : "hover:bg-white/5"
                  }
                `}
              >
                <div
                  className={`
                    flex h-10 w-10 items-center justify-center rounded-lg transition-colors
                    ${
                      activeTab === "dolares-unidad"
                        ? "bg-yellow-500 text-slate-900 shadow-lg shadow-yellow-500/20"
                        : "bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-white"
                    }
                  `}
                >
                  <DollarSign className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div>
                  <p
                    className={`text-sm font-medium ${
                      activeTab === "dolares-unidad" ? "text-yellow-300 font-bold" : "text-slate-300"
                    }`}
                  >
                    Compra de Dólares
                  </p>
                  <p className="text-xs text-slate-500">Solo esta unidad</p>
                </div>
              </Link>
            )}
          </nav>
          
          <div className="p-4 border-t border-white/10 space-y-3">
            {/* Enlace al panel admin (solo para administradores) */}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-violet-300 bg-violet-500/10 ring-1 ring-violet-500/20 hover:bg-violet-500/20 transition-all duration-200"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/20">
                  <Shield className="h-4 w-4 text-violet-400" strokeWidth={1.5} />
                </div>
                Panel de Admin
              </Link>
            )}
            <p className="text-center text-xs text-slate-600">
              MantenimientoVehicular © {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
