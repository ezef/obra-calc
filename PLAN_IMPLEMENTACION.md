# Plan de Implementación — ObraCalc (Calculadora de Materiales de Obra)

Documento de referencia con todas las definiciones funcionales, técnicas y de diseño UI/UX aprobadas a partir del mockup en [mockups/index.html](./mockups/index.html).

---

## 1. Stack Tecnológico y Despliegue

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS.
- **Íconos:** `lucide-react`.
- **Tests:** `vitest` para pruebas unitarias de todas las fórmulas y cálculos.
- **Persistencia:** 100% client-side en `localStorage` (sin base de datos ni login), con soporte multiproyecto y respaldo en archivo `.json` (exportar/importar).
- **Hosting:** Vercel (build automático con `npm run build` al conectar el repositorio o subiendo `dist/`).

---

## 2. Unidades de Entrada y Salida

- **Todas las medidas de entrada se ingresan en centímetros (`cm`):**
  - Paredes (ancho cm, alto cm)
  - Aberturas (ancho cm, alto cm)
  - Ladrillos (alto cm, largo cm, espesor cm) y espesor de mortero de unión (default `2 cm`)
  - Columnas (cantidad, ancho cm, profundidad cm, altura cm)
  - Vigas (cantidad, ancho cm, alto cm, largo cm)
  - Losas (ancho cm, largo cm, espesor cm)
- **Presentación de materiales en resultados y lista de compras:**
  - **Ladrillos:** unidades (`u.`)
  - **Cemento Portland:** `kg` totales y **bolsas de `25 kg`**
  - **Cal (Hidráulica / Aérea):** `kg` totales y **bolsas de `30 kg`**
  - **Arena (gruesa / fina) y Piedra:** **`m³`** y **bolsones de `1 m³`**
  - **Aditivo para capa aisladora:** **litros (`L`)**
  - **Hierros (`Ø 6, 8, 10, 12, 16, 20 mm`):** **metros lineales** y **barras de `12 m`**

---

## 3. Reglas de Cálculo

### 3.1. Paredes, Aberturas, Ladrillos y Mortero de Pegado
- Cada pared admite **alias opcional** y una lista de **aberturas asociadas** que se descuentan exclusivamente de esa pared.
- **Área neta (m²):**
  $$\text{Área Neta} = \max\left(0,\; \frac{\text{Ancho}_{\text{cm}} \cdot \text{Alto}_{\text{cm}}}{10000} - \sum \frac{\text{AnchoAb}_i \cdot \text{AltoAb}_i}{10000}\right)$$
- **Catálogo de ladrillos (Espesor × Alto × Largo en cm):**
  - Ladrillo común a soga (`12 × 5 × 25`) y a tizón (`25 × 5 × 12`)
  - Ladrillo hueco del 8 (`8 × 18 × 33`), del 12 (`12 × 18 × 33`) y del 18 (`18 × 18 × 33`)
  - Bloque de hormigón del 10 (`10 × 19 × 39`), del 13 (`13 × 19 × 39`) y del 20 (`19 × 19 × 39`)
  - Ladrillo HCCA / Retak (`7,5 / 10 / 12,5 / 15 / 17,5 / 20 × 25 × 50`)
  - Personalizado (alto, largo y espesor editables)
- **Rendimiento dinámico según junta $e_j$ (default `2 cm`):**
  $$\text{Unidades}/\text{m}^2 = \frac{1}{\left(\frac{\text{Largo}_{\text{cm}} + e_j}{100}\right) \cdot \left(\frac{\text{Alto}_{\text{cm}} + e_j}{100}\right)}$$
- **Mortero de pegado:** volumen calculado por diferencia entre el volumen del muro neto y el volumen de ladrillos base, con dosificación tradicional `1/4 : 1 : 3` (`123 kg/m³` cemento, `211 kg/m³` cal hidráulica, `1,06 m³/m³` arena gruesa).

### 3.2. Revoques (sobre área neta de cada pared)
- Selector de caras: `Ambos lados`, `Solo Interior`, `Solo Exterior`, `Sin revoque`.
- Checkboxes independientes con etiquetas limpias (sin aclaraciones técnicas entre paréntesis):
  - **Interior:** `[x] Grueso` (chequeado por defecto), `[ ] Fino`.
  - **Exterior:** `[x] Capa aisladora` (chequeado por defecto), `[x] Grueso` (chequeado por defecto), `[ ] Fino`.
- Consumos orientativos por $\text{m}^2$:
  - **Interior Grueso:** Cemento `3,0 kg/m²`, Cal hidráulica `4,7 kg/m²`, Arena gruesa `0,023 m³/m²`.
  - **Interior Fino:** Cemento `0,5 kg/m²`, Cal aérea `1,7 kg/m²`, Arena fina `0,006 m³/m²`.
  - **Exterior Capa aisladora:** Cemento `4,5 kg/m²`, Arena mediana/gruesa `0,007 m³/m²`, Aditivo aislante `0,30 L/m²`.
  - **Exterior Grueso:** Cemento `3,0 kg/m²`, Cal hidráulica `3,6 kg/m²`, Arena gruesa `0,023 m³/m²`.
  - **Exterior Fino:** Cemento `1,0 kg/m²`, Cal aérea `1,2 kg/m²`, Arena fina `0,0065 m³/m²`.

### 3.3. Columnas, Vigas y Losas
- **Columnas (`cm`):** $\text{Volumen (m}^3) = \text{Cant.} \times \frac{\text{Ancho}}{100} \times \frac{\text{Profundidad}}{100} \times \frac{\text{Altura}}{100}$. Calcula además hierro longitudinal (`cant. × hierros × altura`) y estribos opcionales en `Ø 6 mm` según separación en cm.
- **Vigas (`cm`):** $\text{Volumen (m}^3) = \text{Cant.} \times \frac{\text{Ancho}}{100} \times \frac{\text{Alto}}{100} \times \frac{\text{Largo}}{100}$, con armadura opcional.
- **Losas (`cm`):** $\text{Volumen (m}^3) = \frac{\text{Ancho}}{100} \times \frac{\text{Largo}}{100} \times \frac{\text{Espesor}}{100}$.
- **Dosificaciones de hormigón seleccionables:**
  - `1:2:3` Estructural (~H21): `340 kg/m³` cemento, `0,50 m³/m³` arena, `0,75 m³/m³` piedra.
  - `1:3:3` Estándar: `300 kg/m³` cemento, `0,58 m³/m³` arena, `0,78 m³/m³` piedra.

### 3.4. Desperdicio Configurable
- Porcentaje configurable en **Ajustes** (default `10%`), aplicado a los requerimientos netos antes del redondeo de bolsas y bolsones.

---

## 4. Diseño UI/UX y Navegación

- **Estilo visual:** paleta cálida y clara (`#f8f6f2` fondo piedra, `#ffffff` tarjetas con sombra suave, acento terracota `#d95d39` para paredes/acciones principales, azul `#2563eb` para estructuras, verde `#15803d` para ítems completos, ámbar `#b45309` para saldos pendientes), números tabulares (`tabular-nums`) y baja carga cognitiva.
- **Navbar de una línea:** logo, selector de proyecto activo (`+ Nueva obra`, renombrar, duplicar, eliminar), 4 pestañas (`Paredes`, `Estructuras`, `Lista de Compras`, `Presupuesto`) y botones de **Guía baldes** y **Ajustes** (modales por *progressive disclosure*).
- **Pestaña 1 — Paredes y Revoques:** layout 2 columnas (`split-layout`). A la izquierda tarjetas colapsables de paredes (una activa expandida con chips de aberturas, selector de ladrillo/junta y checkboxes de revoque); a la derecha panel fijo con totales vivos.
- **Pestaña 2 — Estructuras:** mismo layout 2 columnas para Columnas, Vigas y Losas en `cm` + resumen fijo lateral de hormigón y barras de 12 m.
- **Pestaña 3 — Lista de Compras e Histórico:**
  - Vista a ancho completo con barra de progreso y tabla consolidada (`Material | Total necesario | Ya comprado | Falta comprar | Estado`), **sin inputs directos en las celdas**.
  - Botón **`+ Cargar nueva compra`** que abre un modal único donde se pueden ingresar cantidades para **múltiples materiales en un mismo viaje/compra**, con botón rápido `Todo` por material, fecha y proveedor/nota.
  - Sección **`Histórico de compras`** debajo de la tabla, mostrando cada compra realizada como una tarjeta con fecha, nota y chips de materiales cargados, con opción de eliminar.
  - Botones de **Copiar faltantes (WhatsApp)** e **Imprimir / PDF**.
- **Pestaña 4 — Presupuesto:** precios unitarios editables por material, calculando **Total estimado**, **Ya invertido** (cruzando precios × acumulado de compras) y **Falta gastar**.

---

## 5. Estructura de Archivos de la App React

```text
src/
├── main.tsx
├── App.tsx
├── types/obra.ts
├── data/catalog.ts
├── utils/
│   ├── calculations.ts
│   ├── calculations.test.ts
│   ├── formatters.ts
│   └── storage.ts
└── components/
    ├── Navbar.tsx
    ├── WallsTab.tsx
    ├── StructuresTab.tsx
    ├── ShoppingTab.tsx
    ├── PurchaseModal.tsx
    ├── BudgetTab.tsx
    ├── SettingsModal.tsx
    └── GuideModal.tsx
```

---

## 6. Verificación Prevista

1. **Tests unitarios (`vitest`):** validar área neta con aberturas, ladrillos con junta `2 cm`, mortero de pegado, revoques según checkboxes, volúmenes de columnas/vigas/losas en `cm`, acumulación de compras por ticket y presupuesto.
2. **Build de producción (`npm run build`):** validar compilación TypeScript y Vite lista para Vercel.
3. **Prueba visual/funcional en navegador:** recorrer las 4 pestañas, crear/cambiar proyectos en `localStorage`, cargar una compra múltiple y verificar persistencia al recargar.
