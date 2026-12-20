/**
 * Salaba Treasury & Payments Tracker
 * Single-file React 19 + TypeScript + Tailwind CSS v4 + Supabase + Lucide application.
 *
 * Environment variables (Vite):
 *   VITE_SUPABASE_URL
 *   VITE_SUPABASE_ANON_KEY
 *
 * Security note: all access control is ultimately enforced by Supabase RLS.
 * The role checks in this file only shape the UI (hide / disable write actions).
 */
import { Fragment, createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { FormEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react';
import { createClient } from '@supabase/supabase-js';
import type { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  Banknote,
  BarChart3,
  Bell,
  BellRing,
  Building2,
  Calculator,
  CalendarClock,
  Check,
  CheckCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Contrast,
  Crown,
  FileSpreadsheet,
  FileText,
  Filter,
  Gauge,
  FilterX,
  Hash,
  Landmark,
  Layers,
  LayoutDashboard,
  Lightbulb,
  Loader2,
  Lock,
  LockOpen,
  LogOut,
  Palette,
  Pencil,
  Percent,
  PieChart,
  Plus,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Settings2,
  Shield,
  Snowflake,
  Sparkles,
  Table2,
  Tags,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Supabase client                                                     */
/* ------------------------------------------------------------------ */

const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env;
const SUPABASE_URL = env.VITE_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY ?? '';
const IS_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// Placeholder values keep createClient from throwing when env vars are missing;
// the app shows a configuration screen in that case and never calls the API.
const supabase = createClient(
  SUPABASE_URL || 'http://localhost:54321',
  SUPABASE_ANON_KEY || 'missing-anon-key',
);

/* ------------------------------------------------------------------ */
/* Brand identity (Salaba Energy logo, embedded so the file stays      */
/* self-contained and the logo also works inside PDF export windows)   */
/* ------------------------------------------------------------------ */
const APP_NAME = 'Salaba Treasury & Payments Tracker';
const SALABA_LOGO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAANUAAAC4CAYAAAB0KqkHAAAlQklEQVR42u2deZgkRZnGf9VdXcOpHAu4IMohjrAgIyMMM1zOsaAIKMulIJfgyqECoiACMiCHBwgCwiIKcqgIKIuoDMIAct8Ml6sCIoKCHAoCA1RXd+0fX4Qdkx0RGZlV1ZVRle/z1NMzVXlnvPEd8R2VTeb8Fz2IlYBVgFFKFAkV9fdBYKSg1zgIvAdoAv+n/mZCtYdeWBWYD2xejt1ocCrw+S5fw7LAKcAuwBKObf4J/Az4NFBPnTl6RFJtANyr/q1veqAcs4XFqJIIgwkJNpFYC7hZaTX6miqWaxlRY0l//1c13v7Wy5JqFUWoRkmmaDCg1KqGGoNvApMm8PzzgK3Uv/U1DKgJ+RbgSUWi1YBNDUI1gJWBZ4FfAR/uVVL9rhyjUaMB1ICjgOMn4HzaRtJErgJfUCqgD8cCXzH23Vodq2KbMWLGdsBShpQqESdGgK9OIKFGFKGOUKQ4JWDfY9S2R6t9G4lj9oxN1TRmu15WcXsJdcdkXgUuAvbo8FjRWAZ4Oeex3g48pcg5qP5We2HAHeghVBMYUv++HlgAvFjaW111TKyCeGbXdby3BrA7cCjwfJvP/33jOgbUuG/Fpf+0klqmXfh9YJ/YJVVTPaRRywus+QzJEl1FRU1wy1qkVlXZyGu38XxvA55R56qp/5ueuzOBycCw5TpfB34O/MBx7Pcga1naPlsKeC1WSXWyQaAk0WrAZ9XDKlHMyXA54EZgi4TEaqiBuinihWsH5qm/NeAMxrvC91RkcGF74HzGPJYmfgecg6xfAfwCmBmrpGo61L4qcCewcTl2o3mPzYQqVk3aKG0aK1Xs62HPImtVDcc5hw1TouI5h5aElRhtjMtSfp9ejtVosKVhm5jSahD4VBuOf6RB1DNStq0CfwB2ULbRHsA3FaH0BH6QY9/zFaEAjohNUi0JvOqRUlm9R7OBmerF1tRnMfV3kvr3gDFTDRh2XNNQNx8BrgBuzXg/71fX/DLwd6Wbh0x0IymzZhYMIOE5oxabooE/2qGprvka4Eo162fFU4g3zXyng9ijG7JiAbC++vcU4AGPpAK4wzIpH4e40QEuRcKZkvh3JNIC4MbYbKr5HuOXQELNBuYqvb1d+CDitQIJFt0XuDtgv3uUUb4ncJJ6OTFie+B/1L+vBz6jDPgQzAQetUwaVeA7jHl582BN498PBDpRknjR+Pdijv2eMSaZD8Sk/q0HTHNIqUHSFw/XVzd9nSJUXR3L9RnJ8Gko3bsOvBe4S51r9cB7uwAJf6kA1yZUoZEIPg117yPALOC36v5DbNvHgBss9kwDOMDQErKiYjggXgncpwa8VZFxHWBX4DTD5rvfs+8L/zpxROrfc8AKFlINsGjAo0siTFUqzojDk9MuVNQ5htS/LwD2ynGcO4GNiC9aJHn/96lnn6aCjljutaok3+wc11FTqilKaq7j2C7NUTGSUEl9k8OaEM9i6AcdhNKLea6ZYVlFnqlqJh21GMad8GjpQVJXql2e801T0rVKXIv0yfvfQH3nc1uPAt9zSKtZSkvJitEEwUIwYpy3YYy3QeCdKftOik1SucKRqkiuy1st+/wbYyvz3Z7tqx6dPQR/Ui+1TrxRIVVkDer3Ke95JDEJVZUTZ/kWxo3v2WtJpc/7NBKd3jDOH/Le3iAil/reDmLomWhLyz5DilCjBVGfGjk9cxqrKXWwRrzZzMPIYunKnm0+y1iOlfnslgM+muOcf8mw7SCy4Ly6UuOqxrO+MmB/LaleiIFU5zkGYw14XA22JF6xqABFIdbfc+6/sXKA1CIlVSVgoJ+ppPGg5bcrcpzT9EDuErD9kurvH5XEqqn3tp3xmw27GPd4TdFJdWJC101iC8t3l7FoaH6RUFd23mk595+mjhFreFnDkEgubKMG56hlv7kZz3es8e+QtH1z8v7PxMQ837Pfkca/f1R0m8qmY2s9dz4wJ/H9ikhsV5E9ZjrgdyXEo5kVUxDXbqw5ZBXSPWlPI1HtjYz7+cbQoLKzX0z8/gwSZAvjQ9z+DKzKWAjSOoxff1secaf/KxSqyJLq4hQ7ZI7lu0ciGFT6md+Xc/8F6uXHKq30+/xfzzZbePa7JOP5TjPUSdv4eJvx76SHb0vD1ABZf0viCWOiP9p8wUVDDdgNdzjSeZbvt1UzUQwz+LCaiT+Sc/8PEDca6t5Xc/z+OPAb7C72XZDllVAcYpgQKyFR5SZWBWYgAQHvTvz2O+W4mAFsojQhE98EljbMk+OhuC7165AFv0YG1cEW8VxkFahJuLvWhpOALymCViIkVhV4SdmYLonuWhB+HHhXhnNtgaSa6LynA4GzWrz+fYFzEVf6Ysha2sNFlVSrOQiFItTRlu9PSHFoFFUFAvh6zmMcYQyyWKXVMsDHPLbneQ5ptWZGaf0b5UyYpEjwHSQ4Ni8uSRDqeE2ookoqm5EK/sjlZqSGu077X1bN2lkxEwnjidVpERJi5loQJoeE/g4ST6jJgFL7QrMLpiGR7BjH+Cmwo81oLgpmOQilw4u2sewzP2LbQg+KW3PufwOSAxSrtNLu6vNTbCLbgjDA/hnPdyDwOUUGTdZb1L+/hj2Nf12kkm5TEUoTfDF1rB3HvdSCSSpfOJJN/14VcXvGaleY97dpTnLpcKxG5Pe/NJIr53LsDCbU+7wudpTz4Y/G/0ewLzjj2WZ5HAv5RZJUuzoINWqoOkk8klMNKKIamLcmwwuI2zj2UmwLPL99mPELwnoC/m6Ocz2hjrcb8A8LoZoOe/4lxPtYwRMZUyRJ5fLeuSrs7IhET/RCIU1tWx1N/iqtroXymKTVVsCvHb//FUnitGkxkwhoHBDg+NkYyQzQAdovISXF71HqYZhOXxBSHY2kLbvWpVZkfC24mFzoWQbWUM6JYifEoxXrJJOWQv8uJEM4qepXgZuwLxh3zftSBBznIEcVKTGVJNTJhp7ba7gm536XIWFPsaqB+l0e7vj9MaUiD1mcFpszVoui6yiCpDoPSe9wSankzKV1616sn67VwMmIVy8r3oF0rIjVcZMmrVzv3pdX15eSykeocyzf30jvQg+me3Lu/2dkYXIo0vvXjojZnknnfOwLwm/B4t7uR1LNSxlc+1n06s0ZX6K3l9BA3Mv/nXP/j1ueY0ySGsbSLmz4pOfeLut3Ui2PeHtc4UiHWb5/ONLBklVaNRxSOhT7qdk8Vk/g1im/fxH3gvAJ/WxT/QFpERkajvQJpPBkv/SiqgI/VPedB68i2aqNCO87ZOLUBUXbtSAcvaSa4SCUDkeyif+L6K9u88PI4uQqOfefmlCpYrrvEGyFe0H4in4k1Q2O72vISvV1ie/PTBiy/QA9296dc//fI06doR59PtchWd41ixr4UcbnPvU0qXZmrKBGUkqhHBFJdfBA+rMFaQOJIsibzDgnMqdF1pqMm3ik8V39RKqfeKTUw4xPeb6Z/sYo/tTzNLvjGBYtt1VkNMlWLepx4HbsC8LvJF9l2+hIdYhx01h04c0S3/8H0oVhuI9JpQ3xk3Luf1zCARADdM3yaUjNvxBp5VIRe55U38IeWjQEXMX4RL0HI1JdOqkSDSOp83kjBjaO7BnqUK0XPPa3OSH/APuCMPjLoUVPqrM8+i9IwUIT+6jra1BCE+I3Ofe/U01Q1Uju8zb19ymki8qyKfvt7Zh8R4DTe5lU++MOR7J1ufsevRkw24rTYn3yd4rcPGVSK4pNhdJaQNI5XmQshd2Hw3HnRZ3fi6T6RcrM9LnE9+dGMAC6Nehuy7nvy0i0wVCBn2uV8Z3gFyKlw9Ka9H1D/bVFWuyF0ZWjF0i1JJK56QpHOiTx3SSk/NNwySGn0+KonPsf5Rh4RcIxif8/pP6GeIFnM35BWOOGXiLVTY7v9Ys9LfH9zaVzItVp8dUWns+2FLM0XRWJzv9z4nuzTHNakPH1SE6ZbUF4OvC+XiDVekjTL1c4UjJb833AhqWU8qp/mkzXtqCKP1VQp8Usy3dvGmMmJMh4E2P7JG7tBVLd7vi+pmaUpBS7r5RSQRhWqs7knPtvWDCbtQr8GHtv3sUTJDkz5ViPMdbLKymtFiespU5hSaV7+rjCkZKG5/7GzZdIVwPB3psrBH9DPGJDBbqXXR2/L58gxoEB1z3DI+kviZlUV3qk1AKkiIeJs4jfhV5pwycUdWQxeO+c1/pJy8DuBgaBz3h+f4/lGq9OOeYo0sA8qeLq8fWNjg6CDuVT7a9IYgtHGlISbKHx/cXYu3zoAMtRi47s6udacfw1J5GKhQgxw1eI0ofdgQu7qB2E5E49z/huLlUkdeixABvU1d+s0umbajdcUmcIqT1tEmpJRahhY4Dr8mMTbUzXGUt+0y+7YRC7rq6zAbymtn3dmB1H1O+6tvubxncD6n4GWDQaW3e2GEXqcw+rz0L10c9i2LCnGmq/N5Cu78vlJNVFiPd1uS4SazPPb0spQtkK2dxLetjWl5FunLZ7+yWy1BMFqU5JMYJ3dHhk9PqCaWDeBlyORFyUtlZnMBWp2DrKxLraq0hWgq8y7wcc3+tCLzuoSdqFkxSpkiWjG0jK/ork62Y54TbV53GHI30r8Z2uCFpX11JDSk1tp0i2CVIcviRU5/AnZaN0o0H3xim/n+BRD5tqwk3DLNwLwvfH4Ki4IsXDc2ji+9sN6TSA9LN9K2OxXyUmBlsbA3Ui7MuqsqNf82wzCQmmdU2oWvJ8JeVcNyi7zOZiXxlJyy8sqWpIGrMrHOmAxHcHG9dwjHqZD5Tju2v4orJ5O+2BrRhOEh8eDjhWg0U70LvgWxCeV2RS3ej4XocjnZ34/lTjGo4rx3TXcbIapJ1WAwdJ7ys1E6nxGNp04MqU3x9Fan3YpJU2Wdo3a7TJpa7LDdsWemtKdzYXKu9BmmktVo7lQmF9ZA2xUzZsaPkxs/FEM2DbIaTV6cspZG6QrY90VyXVfR6V8NkEobZBgiZLQhUPD6h31cmljE1Sfj/aIEtIGJUmQ1rO1QiyJle1kBJl4xVGUm2l9FKXlFpNSTGNJVh0napEsbCEciC0u8lBVZF2SoDkyXPuKuLpC0m/d3mnF0fW/rouqeZ5pNS9CUJREqrwWIjkXQ3RvgpMWhrMSNmu1bSf6wO2OdIjidtSuatVUu2TMPiSD3F6C8c+UT2k1w1VoN2fYWUML1TnsX1eQ1pY/gNZKPybmij+BPxWHed9PUasExI2UKsYQmLxfBOqzu7Na8+FNtc+0TH2G8D71aer6p8vtuonwMcyHm8u4zM/tT7ccOjStpmtQng8YKsoTF+kNmM2UuKrVafFAGOhWT7o2u+ttFgNPdccJB+tniBXVd3vUKs3nBfHpXhnshDqMHUcTag3GYtv07F3g4nPQOIhJiO9TYmkA3JHjGO2+tGxeP/Ro2rgfMQVXW0DqT6dss0eilB1Wsvx0upqWnPt65DyZzYXexWJRe2KpPIZfCchwYwhxqUZKBpTtLhunfqhHravllFqb953k9WF3o6kSe1iT+udvBbSeSYprUKlXdsl1Y9cJFV/Qwi1pkGoBnGmX/QyoUCKm57VojqUFt93cYrGk1lQqL9pXsBHEUdazSHtTp1oSeWTUp9Cavb5sLYy8mPsTauXCg6iC4Uau4SmMfGFDv4qsn451bPNksqWqtPe6B4trdJyrobUuUP7TXdMUrlC9QfVzaQRaoWICYUxa/cLoUDSdbI0OXDVxk/ioTbY9j5p9WDKdsNKUlY9tlfHSbUcsiI+bJm9K4S5I58L1LOLikqAStNr+CkSGROqBg4B5+F3oc8GVic8vi8rdKGXnVO2292z/2xy9LnKSqr7HYSoAU/jDlfSOMy44BihE+vupP+wfqDto8fUPinbXaecE50s7NnE3brJxFEeafVwJ0m1KRI466qOtFHAMb5OvMVdmhnusxfxHJIvNxQwpvZN2Wau8Uw7WSZNj7W09BBXMmRDmStbZzlpFkdF0yFlqmrmTlOJrgG2jFxKncH4uu/9Bh2JMoB90b+ZMlnrLNyJtKlDnA5bqjFqWxDOZK6ESqpPOAilH2oaoVZQF12PcBCZC8r9TigYq7vn0jjSxsKtXbKpf5Xy+69xLwibpkvbSHUR7upIFwXs/1hOG64I0Hr/ziWfAFm3et0y+KpIIqCv1+7aSDzoRGsrdWRNMa3P1YyESWOOga+3k1RfSjFQ90jZfxek8k2sap8uUX1Zyad/YUpiTOi/m6fsd0+XpJQe52kOpkcRZ1zNoZFd2i5SnYR7ceyrAftfQhxNnH125JSSR4vgD0j5hCFDY/ku/lykfZFcrVbj+/KigSwGz0rZbppDiDSAnRir7Z6bVOd77AxIr2TzXYc4jQW6F/EzJY/GYU5iLKQFzZ6rBma3TYD5Kb8PI2F4Li/nba2Sai/c1ZH2CDj2p4i/Lc52JX+ctubn1VjYM0BbKQL0WP5Myna7efafQkqQg49UroBEXe0zzUHxUJf053ZgVKm3B5Tc8eJU5Zi40LPNW5RdPVygyeCMgO2+gntB+O48pFoKKblbtwy2CmOr6y68H1gnUilVMUT/2SVvUjEt5fcHCza5alvpvJTtvuq47oahxWUi1V2O32tIJaRHUi7o7oillK7S+v6SLy1jK+CdFG99chhpQZQ2PrdRmpnNxX5+FlKti6wnuMKRNki5kC8nGB0bdNWfe0tOtIx5dD6+L682Aulxgb/EviCspd2ZoaRa4DhBDVkNfzHlQk6gjO8rMaY+dTq+rxWnxU4B27lKRuuujqmk2oGxSp62wbZpygW8K7F9bBhC+jXVS060/ByPisSmTvME/kFpLq5y2Delkepy7GtKQwGGHaS72YvsnNAqwSElJ1pGt+L78iAkAn0jh7BoIImYK7pIdbBDzGnsE3DyNSIdBFrv37HkQ8tYF9gwEpu6SVidkTrwY9wLwr93kcrVXK3KWH3rNMSYEVthrOb7T0tOtIy7I7rWLOrprh7bbBlg2ySpTnPsoH8/PvDES0U4CLRkXq/kQ8vYH2k8EYtNqr2S6wduPxf7gnAT+HmSNAdh99gNZLQxYnSjDwH/i7hOS7SGsyhGfF9WrBC43bEOW1Fz56NJ9W/EMYOfluHiBiIdDNuXfGgZ/ZIacw3udbdtNQkmOwiRp4BiTO1FdXzfviUfWsZyiJMn1qWIVzNse3/Kc2DA8Fy0Iz3jsYicE3rS+H7JiZbxQKSainaR35FhH190yIvJh5CUTHkW7q6N5GGOKGJNKfnQMrYG3k689Ueywtc26WaTVF+wnED/dmiGE/48MQMUFTWkRuEDJSdaxi8pZnxfqNTJGuM5x+J/0Ny5wCTOKQ7xPYp0Lc+CebTY32eCRH4Zhd46TjCeaayhaVdm2PZrDqExCHwcC4k+4iAVhNWiSD7oomJITSLNkhMtYXEkIyH2zO4sY/tw7HUvF2JkNw8kVLeFjF/caiDBkaG4xThZ0fTniqHulmgNt7RglxQBVdJrrJi4zaP1rGGzmzTenZBQSbUuFOsV0LbSev9HSj60jClIXl2sOXODGaXUWki9wrpF67kB6QPtJNVfsNc9qyNZnKG9bR9GsoOLYlvp+L6/YoSTlMiN2Bs0VICZGba/z8EXsJQ8s2001SKtBgyyhGJDj9SbaOhrWDfDPp8tuWPF59QEFetCr+7ccmPg9nsjMa02W2quVQy+Y421XerbeglCNJCyuaF18BpqEK9XAGINIRHoFwZu/04kHOUvpLcH6jfcQbztZHVD9tUJd7Dc7yAULmnnWgHf0bHtKNn8+jsVyJjNkiul0xfOLTm0CK6I/PqHkIItCwO390Xb/KfrB19YybGM9+BpiXNwhhv5Mt1bGNTxfXtl2GdbJGpZz2RljpVgRSQKO1YXup7YPxm4fU1ta5NSj+NpXZrWn6qJeM1sfYiySJ+mcayJfIj6GgdzXqtuyLwSY21V+xV/AVYm7ipZexDWpQbgd0iwuY1USwGv5ZFUIP1QXQPyBxln/4lWAUfU/WVJPjze2Nec3Rb0OaG2VYSK2TlRz0CoqYpQdctxLvURKkRSgb2Dop7Bbd30XHhWzfgTMdNV1GRwF+kVVM19RrHXO6whpYsv7VNSNQ3nRDPCax8CVkGWVPJqVnpMpQqHkFD9jTz6aZYZfL2EXdZpW4oMhALJ/rVBl2z7SZ8S6iTLBBubc+LGDIT6YkJbMcfBfiEHCCHV3UjOVdJpUQfei6w2h+B5JLSlNkEP8hsZtl8D6e4x7JHU0H+11ZdEmv7FHt+XZaH3G7hd6Oe0i1QwtpDbtOybxcW+2QQ6Jw7PsN9dCQlsw7CaqZbsI1LdFvBcim5LHdkGbQUy5N6FkuoVpFlWMuyoASyNEfYegG/TuWBbHd/34Qz7bA8sH2Dr6YHVL4vBU5UmErO37zXgxMDt/w2JC7U5J24jQ+5diKPCZrCSx4BLHGekAzp6FXgaWDXjtYS6+7XTYibhYS6xQldFGomUUFkl7DPA2xyqXyZJnbWmwFkWKdM0dNFQfJL2Lwjr61g7hxEeOnB0w7sbepxQX1D3Gpst1cxJqDmKUDYpdUbWi8gqqXxSJs+CMG1UL6pImaydM0woIznPr6v2Ht+jpIrRha5d50+Qvfy4bUwPqE9mezJP9ZsDPFLm+gzHWd/i/GgVO2fY9qoWzjOM5OLUepBQP7dMfEWEXlesqEluCIk1zUqokxz3OkDO2vp5JJVLymh7420kkrY8uJfWk930eXdDuoqH4F3Aoy2et4osN/RSL6t/R9ZzXk/M0E2P4ybt+1a3M6HV9EmJ71vRGpoOO+olJCsjt0GXFR8CrnZIvfuQ1esQbKY8NE3yuW31LDWagVAw5kJv1ZDfEHG1LugRUukF0sUL7oB4Ffg1cBytVcS6xfPbe1q9yKyYhxQOTLqi60iM2CaM9SjyYaEiw645pcaIklKTM+yzg5qB2mXL3WmZOWNFJ9ajljbsnYr6/6gibhNYQm2ns8qXVL8vZhB8RBH+1jZe12Q1TusJM6iK5NL9LfdDzKn+odS8Z+iei12f53ZgRsZzjdKecCmteh4EnE6JmPCSInLLLvR2OCo0nlUD2uViPyzDsQ4nu4tdkyILob6e2LdVDKiX8u1yjEaFTyhCDVsI9eWWxX0Lkspn6OVhfFYXe1V5bkIfgisKvV26/q/IFslRonuwaUZ51rfaLqk0LvbYZj/McJytM5BD33iWWeVXHXxJw+r6Vy3Ha9cwPfAdn5uYxE3MbMeFtENSuZivjdPFgTcCjxOSXartmK0QD1AI1kK6jA/TueDQKvB35bwpMbHYE0maTXu3NeBNhx31e1rw+LVbUgEcYbGJ8gSgrh9g89SQVfNfZzjuPe0S7R7Ukf5Ee5VjfEJxtSJUSENsX2+p97XrgtpFKl24fdAy0NYmPKX9BSSurpbinMiSQrIT8BY6H22tkxnPL8f5hODdShv6oJpk0yooTwPWwR7fdzGy4F0oUoGkm7va8WRpqjUrRUr9U6mJobiUick2NlXfC8ox31HcodS14QxS5lb1jgYs2tTu7by4dpLqUjVT2xocLIFU+gzFtzzOjwczHOfkAHWyE06LPZQqWKJ9WBNpqtZUUqeubPYfAi+n7Kuj7m0p8vu0+0Lb5ajQmIK9omfeBeHkIm1VzSoXZ1DHupFkVwWeBFZLub6RkiterWR3ZJli+4RJocdSaBS5K75vmA4ERbe7R+sC9XEtCGdZJN0zcX16AIYWt5zXxQFRR0pH+5YJtLe0/Ng/bwLfU4RqqmeqEye1GrdnwLvwjZepnXj57ZZUKFXvNdqzINwwJI7efxLp9ecmI8UQu5UKbhbx9N3vVor8b5aCyfoMtSSy5e4tJL1eyIpIDJ9NSt1Im9alOi2pUDd7lccmuinDsTYwJF3FIFoa7u3ygDDbdfo6S16DVL6dpAhYfsY+AxYHkPn/kA4uvuWcmZ16+QMdOu52HrVoM+Adgcd5EIkC14U73wxwOnxMzWBFKFgyjER9LOXZZgYlsmAIKUL0RMp2s5AUJJsL/eROXuBAB499skVa6fPdneE42sU+SliKxY8pRk8sUw283bPN40rvr5Z8CX6ecwK2nc9Y6W+TUDBWMDM6Un0x8SBMabUiMDuDOnkBYwvLvmj2Uw0CFgW6T9d0zzY7WQZOifEYDCSEK0UeJqA9bSccFSb2Bs6jfS528McSNilmnTp9r777PQqpe9EouWNFlihylwv9OaSef0cx0OHjn594IEmCZOkOfpD661pXOLDAA0Kv/Puq5h4fIIn7FXq8TA/Y9kbPb+tNxMUOTMA55njUomMzHEdn1u7g+P3MAg8Kncz4tRTSbFmqf07nxC2kh7tNBrZwOCeuZIJ6jE0EqeYjVWNdhvjlGY61E1LPIgld3yCGCIVrU357unRaWBFig99lGdd6kvroRM6gE4GpHmm1g0GKNFyOveHWXh7DtEhoIOsjvkI1m5b8GSdlTiZ9wf9jSDbCcE7nRnSkek5JLNcMnMXFbptx1o1soPgWp59ElgVKaTWmKoeQ4sdKU6lYnBsn9yKpfLZVHcnMbSUOK6bZvY4sTh/g2WZXi/rSj6gQVmbhux5NZfNuGNATiXNxLwi3UtNtrYgGio5l/E7KdoepZ9XsU0JVkaiJq1O2qwGfwu5CfwhJF+lpUv23Y/ZtINES+7UwUEcjGSwmSXw9hL+ZUIH6EVNaVKW7UpJ7oAvnPMQxUEZorf1nbGrSMOLNXNmzzQf6VP3TKe7/TNluurKnbS707xNecKi9OmuHIyrSZmubyD4nh8T6B7AM8UUjVJEqvz5i/RFYnf6JtMjSwuZNpf41cu7fM5IK3GsGDeDTOY73SKQDqIF02tjBs83m9BcGkHIEafi8hVB6/927fQPdwJVIH2GX2/iOjMe7LtIBVFGDwrcA/jQSP9kPLnbdp/eigG1PcWg6rxFWbqHnSKX1YRvqSGGPd2c41vWR2lWm0+I0z3b7RGw7ZsV7A7bxpchPK4Ko7RYewd7gQF/TbRmOdVMB7qdVp8VB+KvbHkRvu9irwC+VDenDSsB/OaTUNUUwBbo9CGd5pNXyhFUd1Tgu4lk8JJnxdGTZoBfVQH3/2wRse4/ntw8WxSjsJt5A1mps0mqEbE0FjolcWjWQRezZfei0GERq86VhK+Dt2F3oJxZmhuiSS91mW7g63p+AJPCFYBfgEuJ1P4ckM/4fUki/V1zsWZMP9VjJs39fSCqN47EvCDeAIzMc5yfIgmGsKpImylzPNjPpPYQ4F3SKvC2950NFupmiSCrXLKRnoqtwV2hKwtU2NbbZ21c24Cxg/x6QVlUk+XCzwPFhc048RXh1rr6SVAC7OUR4A9gWKRYTgmcRL1LsBv2Nnt8OsBj5sSKkMtL1nt+mFu2GikSqHykp1Y4F4W0iH3ANpRJN8WyzH3G72KtID+a06ryTlcprk1KXAs+XpPLDZS/Ukfi3TTIc60Dij/C+0/PbOWpAxiiR9Xv5UsC2tslUT5a7FPHmikaqm4FHsbvYmykqkc3uaEbutKgBh3q22SzSe6sEOhd2RgKlbSnyBxf25grkqNBYHumo6GpwcDDh3UPWQ0pHd7LXbycH3ihSSch37Q+q+4zFaVEF/qQ0jxDnRMe6yPeLpAJ4EXeDgxH8MXJJPIQE2w5FOJubTRl+4dludoT3tn7ANr4U+elFvrmiRh9s5xlokK2v7paR21XDSOMz18z+vJLcMai5VeBC0pMPJ+FOkb+X7FkMJakUTncMlAZSkix0EDWRop2x2lZaWvnSxg+O4H3q+whp1OZz0GxS9BdW5JdwUIrunGW2mmsYuLE6LZZNkdAbqfdZ1Fodg4RVvZqh1MNhi5Q6mwga5BU9+PQABxHqyKJflnp/GxjGf4yoKwl9luP3u9VvtQLeYxUJjg6pmHWDZTIdNMYDJalaw9nGS7Fdd5byU/cr+6oWKbEGFLH2RzKnbTgQcfIU5R71ksaTyi5Mw+ewp8hXgI/H9KKKjq09BvwyLNq5PA3XIp6jWqSqoCbWdh7SbIek53ebWHo54AlgtcB9vo099vMfSPZBSao24WqkbHTVMnuNAD/LeLw7gKXV/jGG+QwYM3kT6WmVxE6Ic6bWxXdcQ5YC1gjc/nLjnqJzTsRGKnAn5+kX8M2Mx3tVkeoINZtW1WckxTlSJIwoqXWUeg77JH6fC6yg3nHVcGJ04t6S9curyuGwbeD+KyEVpWwu9KuQHLJoUMSIChfmI+n3rkiLVgbL4UjvqF7AFUgNBxO7I+tDJt4gPSEyxGYaTGgRpzPmuQ3Fk0j6RiNB1EEiDIqOiVQ1xJ3qItU82pOsdigS2LuWsgXy2l6jSpK0c1BUUgZ4BVhM/f27IpNZkmA6UnZgqza/m3sRz+N5OfbdRkmjYYvEm0u2xoAlqXLgAqTQootYqyJ18kqE462MXxMKJfjCNtikUaTIZ0FsUQZ7KlJVHC/zdkWsEuF4uYvnPtGwD5OYE+sDjbHy0FEOlWwYqbTziZInUWApxFFkc048rmzoklQThBMcUraibJiLkDycEsUm1Cse1XF6zDcXa428HT33U0eqKv2W+NqW9joWR+IXX1Eqn22h90IKmCLfy44KE68ibT4bDuN3qBzDhYXtnUXrQo/dUWFiNu5Idd1NQ3uWBstx3HU0kWUGl3Y0SCQBs71MqjuBh5WK1/CQq0L/9s2NxdyoKrX97F6+yViwaTlOewYb9/rMEQteRtIFquWYjBK6i8kPkNScnkAvDMYzkCiKn5VjNEocSYE6dpSkGsMVynY6Csm/WqO0owqtHT2JLO4e0Ys3+P/2vyeaj0HI+wAAAABJRU5ErkJggg==';

function BrandLogo({ className = 'h-10 w-auto' }: { className?: string }) {
  return <img src={SALABA_LOGO} alt="Salaba Energy" className={`select-none object-contain ${className}`} draggable={false} />;
}

/** Sets the browser-tab icon, iOS home-screen icon and a default title at runtime. */
function applyBrandHead() {
  if (typeof document === 'undefined') return;
  const setLink = (rel: string) => {
    let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
    if (!link) {
      link = document.createElement('link');
      link.rel = rel;
      document.head.appendChild(link);
    }
    link.type = 'image/png';
    link.href = SALABA_LOGO;
  };
  setLink('icon');
  setLink('apple-touch-icon');
  if (!document.title || /vite|react app/i.test(document.title)) document.title = APP_NAME;
}

/* ------------------------------------------------------------------ */
/* Themes (presentation layer only)                                    */
/* Two themes share every component: "default" (the original look) and */
/* "mono" (Monochrome Clean UI). The active theme is stored on          */
/* <html data-theme="…"> and in localStorage; the mono theme remaps the */
/* Tailwind v4 colour variables and adds shape rules for hook classes   */
/* (th-*) via one injected <style>, so no extra CSS file is needed.     */
/* ------------------------------------------------------------------ */

type ThemeName = 'default' | 'mono';
const THEME_STORAGE_KEY = 'salaba.theme';
const THEME_STYLE_ID = 'salaba-theme-styles';
const THEME_OPTIONS: { key: ThemeName; label: string; hint: string }[] = [
  { key: 'default', label: 'Classic', hint: 'Default theme' },
  { key: 'mono', label: 'Mono', hint: 'Monochrome Clean UI' },
];

/* Grayscale ramp used to neutralise the accent palettes in the mono theme. */
const MONO_RAMP: Record<string, string> = {
  '50': '#F5F5F7',
  '100': '#EEEEF0',
  '200': '#E5E7EB',
  '300': '#D1D5DB',
  '400': '#9CA3AF',
  '500': '#111111',
  '600': '#111111',
  '700': '#000000',
  '800': '#000000',
  '900': '#000000',
  '950': '#000000',
};
const MONO_SLATE: Record<string, string> = {
  '50': '#F5F5F7',
  '100': '#F3F4F6',
  '200': '#E5E7EB',
  '300': '#D1D5DB',
  '400': '#9CA3AF',
  '500': '#6B7280',
  '600': '#4B5563',
  '700': '#374151',
  '800': '#111111',
  '900': '#000000',
  '950': '#000000',
};
/* Accent hues turned monochrome. Red is intentionally kept so overdue items and
   liquidity shortfalls stay unmistakable. */
const MONO_ACCENTS = ['emerald', 'green', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose', 'amber', 'yellow', 'orange', 'lime'];

function buildMonoThemeCss(): string {
  const vars: string[] = [];
  for (const [k, v] of Object.entries(MONO_SLATE)) {
    vars.push(`--color-slate-${k}:${v};`, `--color-gray-${k}:${v};`, `--color-zinc-${k}:${v};`);
  }
  for (const hue of MONO_ACCENTS) {
    for (const [k, v] of Object.entries(MONO_RAMP)) vars.push(`--color-${hue}-${k}:${v};`);
  }
  const M = 'html[data-theme="mono"]';
  return `
${M}{color-scheme:light;${vars.join('')}
--mono-bg:#F5F5F7;--mono-card:#FFFFFF;--mono-border:#E5E7EB;--mono-ink:#111111;--mono-sub:#6B7280;--mono-muted:#E5E7EB;
--mono-shadow:0 1px 2px rgba(17,17,17,.04),0 6px 24px -8px rgba(17,17,17,.08);}
${M} body{background:var(--mono-bg);color:var(--mono-ink);font-family:"Inter","SF Pro Text",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;}
${M} ::selection{background:#111;color:#fff;}

/* Floating pill navbar */
${M} .th-header{background:transparent!important;border-color:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;padding:10px 10px 0;}
${M} .th-header-inner{background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--mono-border);border-radius:28px;box-shadow:var(--mono-shadow);}
@media (min-width:1024px){${M} .th-header-inner{border-radius:9999px;padding-left:14px;padding-right:10px;}}
@media (max-width:639px){${M} .th-header{padding:8px 8px 0;}${M} .th-header-inner{padding:12px;}${M} .th-brand{flex:1 1 0%;}${M} .th-company{flex-basis:100%;}}

/* Section tabs -> pill segmented bar, active tab = black capsule */
${M} .th-tabs{border:1px solid var(--mono-border)!important;background:#fff;border-radius:9999px;padding:4px!important;gap:4px;margin-left:0!important;margin-right:0!important;width:fit-content;max-width:100%;box-shadow:var(--mono-shadow);}
${M} .th-tab{border-bottom:0!important;margin-bottom:0!important;border-radius:9999px;padding:8px 16px!important;color:var(--mono-sub)!important;}
${M} .th-tab:hover{background:#F3F4F6;color:var(--mono-ink)!important;}
${M} .th-tab[data-active="true"]{background:#111!important;color:#fff!important;}

/* Segmented toggles (theme switcher, table view mode) */
${M} .th-seg{border-radius:9999px!important;background:#F3F4F6!important;border-color:var(--mono-border)!important;}
${M} .th-seg > button{border-radius:9999px!important;box-shadow:none!important;}
${M} .th-seg > button[data-active="true"]{background:#111!important;color:#fff!important;}

/* Cards, containers & bento KPI grid */
${M} .rounded-2xl{border-radius:24px;}
${M} .rounded-xl{border-radius:20px;}
${M} div.rounded-lg{border-radius:14px;}
${M} .rounded-2xl.bg-white,${M} .rounded-xl.bg-white,${M} .rounded-2xl.border,${M} .rounded-xl.border{border-color:var(--mono-border);box-shadow:var(--mono-shadow);}
${M} .th-kpi-grid{gap:12px;}
@media (min-width:1280px){${M} .th-kpi-grid{grid-template-columns:1.35fr 1fr 1fr;}}
${M} .th-kpi{padding:22px 24px;}
${M} .th-kpi .text-2xl{font-size:2.1rem;line-height:1.1;font-weight:800;letter-spacing:-.025em;}
${M} .th-kpi-sm .text-lg{font-size:1.35rem;font-weight:800;letter-spacing:-.02em;}
${M} .th-kpi-hero{background:#111!important;border-color:#111!important;}
${M} .th-kpi-hero,${M} .th-kpi-hero *{color:#fff!important;}
${M} .th-kpi-hero svg{opacity:.85;}

/* Pill buttons, filters & badges */
${M} button.rounded-lg,${M} button.rounded-md,${M} a.rounded-lg,${M} label.rounded-lg{border-radius:9999px;}
${M} input.rounded-lg:not([type="checkbox"]):not([type="radio"]),${M} select.rounded-lg,${M} input.rounded-md:not([type="checkbox"]):not([type="radio"]),${M} select.rounded-md{border-radius:9999px;border-color:var(--mono-border);}
${M} textarea.rounded-lg,${M} textarea.rounded-md{border-radius:16px;border-color:var(--mono-border);}
${M} input:focus,${M} select:focus,${M} textarea:focus{border-color:#111!important;}
${M} span.rounded,${M} span.rounded-md{border-radius:9999px;}

/* Payment statuses */
${M} .th-status{border-radius:9999px!important;box-shadow:none!important;border:1px solid transparent;}
${M} .th-status-done{background:#111!important;color:#fff!important;border-color:#111;}
${M} .th-status-pending{background:#fff!important;color:#111!important;border:1px dashed #111;}
${M} .th-status-partial{background:#F3F4F6!important;color:#111!important;border:1px dashed #6B7280;}
${M} .th-status-muted{background:var(--mono-muted)!important;color:#374151!important;}

/* Tables: hairline grid, rounded hover rows, tabular numbers */
${M} table{font-variant-numeric:tabular-nums;}
${M} table thead{background:transparent!important;}
${M} table thead th{color:var(--mono-sub);font-weight:600;letter-spacing:.05em;border-bottom:1px solid var(--mono-border);}
${M} table tbody tr{background-color:transparent;}
${M} table tbody tr:hover{background-color:transparent!important;}
${M} table tbody tr:hover > td{background:#F6F6F7;}
${M} table tbody tr:hover > td:first-child{border-top-left-radius:14px;border-bottom-left-radius:14px;}
${M} table tbody tr:hover > td:last-child{border-top-right-radius:14px;border-bottom-right-radius:14px;}
${M} .divide-slate-100 > :not(:last-child),${M} .divide-slate-200 > :not(:last-child){border-color:#F0F0F2;}

/* Misc */
${M} .shadow-2xl,${M} .shadow-xl{box-shadow:0 24px 60px -12px rgba(17,17,17,.25);}
${M} footer{border-color:var(--mono-border);}
`;
}

function readStoredTheme(): ThemeName {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(THEME_STORAGE_KEY) === 'mono' ? 'mono' : 'default';
  } catch {
    return 'default';
  }
}

function applyThemeToDocument(theme: ThemeName) {
  if (typeof document === 'undefined') return;
  if (!document.getElementById(THEME_STYLE_ID)) {
    const style = document.createElement('style');
    style.id = THEME_STYLE_ID;
    style.textContent = buildMonoThemeCss();
    document.head.appendChild(style);
  }
  document.documentElement.setAttribute('data-theme', theme);
}

/* Tiny external store so every consumer re-renders together (and other tabs follow). */
let activeTheme: ThemeName = readStoredTheme();
const themeListeners = new Set<() => void>();
applyThemeToDocument(activeTheme); // before first paint: no flash of the wrong theme

function setActiveTheme(theme: ThemeName, persist = true) {
  if (theme === activeTheme) return;
  activeTheme = theme;
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* storage unavailable (private mode): theme still applies for this visit */
    }
  }
  applyThemeToDocument(theme);
  themeListeners.forEach((l) => l());
}

function subscribeTheme(listener: () => void) {
  themeListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) setActiveTheme(e.newValue === 'mono' ? 'mono' : 'default', false);
  };
  window.addEventListener('storage', onStorage);
  return () => {
    themeListeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

interface ThemeContextValue {
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'default',
  setTheme: setActiveTheme,
  toggleTheme: () => setActiveTheme(activeTheme === 'mono' ? 'default' : 'mono'),
});

function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, () => activeTheme, () => 'default' as ThemeName);
  useEffect(() => applyThemeToDocument(theme), [theme]);
  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme: (t) => setActiveTheme(t),
      toggleTheme: () => setActiveTheme(theme === 'mono' ? 'default' : 'mono'),
    }),
    [theme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

function useTheme() {
  return useContext(ThemeContext);
}

/** Header control (tablet/desktop): Classic / Mono segmented pill. */
function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="th-seg hidden shrink-0 items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 sm:inline-flex"
    >
      {THEME_OPTIONS.map((o) => {
        const active = theme === o.key;
        return (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={active}
            data-active={active}
            title={o.hint}
            onClick={() => setTheme(o.key)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
              active ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {o.key === 'mono' ? <Contrast className="h-3.5 w-3.5" /> : <Palette className="h-3.5 w-3.5" />}
            <span className="hidden md:inline">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Header control (phones): one round button beside the title that flips the theme. */
function ThemeToggleButton() {
  const { theme, toggleTheme } = useTheme();
  const next = THEME_OPTIONS.find((o) => o.key !== theme) ?? THEME_OPTIONS[0];
  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={`Switch to ${next.hint}`}
      aria-label={`Switch to ${next.hint}`}
      className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white p-2.5 text-slate-700 shadow-sm transition hover:bg-slate-50 sm:hidden"
    >
      {theme === 'mono' ? <Palette className="h-4 w-4" /> : <Contrast className="h-4 w-4" />}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type Role = 'Admin' | 'Finance' | 'Executive' | 'Viewer';
type PayableStatus = 'Unpaid' | 'Partial' | 'Paid';
type RecurringInterval = 'Monthly' | 'Quarterly' | 'Yearly';
type Currency = 'SAR' | 'USD' | 'EUR' | 'AED';
type Row = Record<string, unknown>;

interface Company {
  id: string;
  name: string;
  code: string;
}

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  company_id: string | null;
}

interface NamedItem {
  id: string;
  company_id: string;
  name: string;
}

interface Payable {
  id: string;
  company_id: string;
  payee_id: string | null;
  category_id: string | null;
  due_date: string;
  total_amount: number;
  paid_amount: number;
  currency: Currency;
  description: string;
  status: PayableStatus;
  is_recurring: boolean;
  recurring_interval: RecurringInterval | null;
  created_by: string | null;
  drawdown_id: string | null;
  is_bank_repayment: boolean;
}

interface Facility {
  id: string;
  company_id: string;
  lender_name: string;
  /** Optional public URL of the bank's logo (http/https or data:image). */
  logo_url: string | null;
  total_limit: number;
  admin_fee_rate: number;
  currency: Currency;
  /** Facility contract under renewal/review: unused limit is not usable and no new drawdowns allowed. */
  is_frozen: boolean;
  freeze_reason: string | null;
  frozen_at: string | null;
}

interface Drawdown {
  id: string;
  company_id: string;
  facility_id: string;
  grant_date: string;
  principal_amount: number;
  repayment_date: string;
  repayment_amount: number;
  is_repaid: boolean;
  repaid_amount: number;
  profit_rate: number | null;
  duration_days: number | null;
  notes: string;
  created_by: string | null;
  /** Bank reference number of the financing (facility_drawdowns.bank_reference_no). */
  bank_reference_no: string;
}

/** A vendor transfer paid out of a bank drawdown (table drawdown_vendor_transfers). */
interface VendorTransfer {
  id: string;
  drawdown_id: string;
  company_id: string;
  vendor_id: string | null;
  vendor_name: string;
  payable_id: string | null;
  transfer_reference_no: string;
  transfer_amount: number;
  transfer_date: string | null;
  notes: string;
}

type Notify = (message: string, kind?: 'success' | 'error') => void;

/* ------------------------------------------------------------------ */
/* Constants & helpers                                                 */
/* ------------------------------------------------------------------ */

const ROLES: Role[] = ['Admin', 'Finance', 'Executive', 'Viewer'];
const CURRENCIES: Currency[] = ['SAR', 'USD', 'EUR', 'AED'];
const INTERVALS: RecurringInterval[] = ['Monthly', 'Quarterly', 'Yearly'];
const INTERVAL_MONTHS: Record<RecurringInterval, number> = { Monthly: 1, Quarterly: 3, Yearly: 12 };

/**
 * Conversion rates to SAR used ONLY for the consolidated KPI bar.
 * USD and AED are pegged; EUR is an indicative rate — adjust as needed.
 */
const FX_TO_SAR: Record<Currency, number> = { SAR: 1, USD: 3.75, AED: 1.0211, EUR: 4.1 };

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const strOrNull = (v: unknown): string | null => (v === null || v === undefined || v === '' ? null : String(v));
const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const asCurrency = (v: unknown): Currency => {
  const c = str(v).toUpperCase();
  return (CURRENCIES as string[]).includes(c) ? (c as Currency) : 'SAR';
};
const asRole = (v: unknown): Role => {
  const r = str(v);
  return (ROLES as string[]).includes(r) ? (r as Role) : 'Viewer';
};
const asInterval = (v: unknown): RecurringInterval | null => {
  const i = str(v);
  return (INTERVALS as string[]).includes(i) ? (i as RecurringInterval) : null;
};
const asStatus = (v: unknown): PayableStatus => {
  const s = str(v);
  return s === 'Paid' || s === 'Partial' ? s : 'Unpaid';
};

const toSAR = (amount: number, currency: Currency): number => amount * (FX_TO_SAR[currency] ?? 1);

const moneyFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtMoney = (amount: number, currency?: string): string =>
  `${moneyFmt.format(amount)}${currency ? ` ${currency}` : ''}`;

const round2 = (n: number): number => Math.round(n * 100) / 100;

const pad2 = (n: number): string => String(n).padStart(2, '0');
const toISODate = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const todayISO = (): string => toISODate(new Date());
const parseISODate = (s: string): Date => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y || 1970, (m || 1) - 1, d || 1);
};
const daysBetween = (from: string, to: string): number =>
  Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000);
const addDays = (iso: string, days: number): string => {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
};
const addMonths = (iso: string, months: number): string => {
  const d = parseISODate(iso);
  const day = d.getDate();
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return toISODate(target);
};
const fmtDate = (iso: string): string => {
  if (!iso) return '—';
  return parseISODate(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const computeStatus = (total: number, paid: number): PayableStatus => {
  if (paid >= total - 0.005) return 'Paid';
  if (paid > 0) return 'Partial';
  return 'Unpaid';
};

const errorMessage = (e: unknown): string => {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message);
  return String(e);
};

/* Row mappers (normalise ids to strings and numerics to numbers) */
const mapCompany = (r: Row): Company => ({ id: str(r.id), name: str(r.name), code: str(r.code) });
const mapProfile = (r: Row): Profile => ({
  id: str(r.id),
  email: str(r.email),
  full_name: str(r.full_name),
  role: asRole(r.role),
  company_id: strOrNull(r.company_id),
});
const mapNamed = (r: Row): NamedItem => ({ id: str(r.id), company_id: str(r.company_id), name: str(r.name) });
const mapPayable = (r: Row): Payable => ({
  id: str(r.id),
  company_id: str(r.company_id),
  payee_id: strOrNull(r.payee_id),
  category_id: strOrNull(r.category_id),
  due_date: str(r.due_date).slice(0, 10),
  total_amount: num(r.total_amount),
  paid_amount: num(r.paid_amount),
  currency: asCurrency(r.currency),
  description: str(r.description),
  status: asStatus(r.status),
  is_recurring: Boolean(r.is_recurring),
  recurring_interval: asInterval(r.recurring_interval),
  created_by: strOrNull(r.created_by),
  drawdown_id: strOrNull(r.drawdown_id),
  is_bank_repayment: Boolean(r.is_bank_repayment) || r.drawdown_id != null,
});
const mapFacility = (r: Row): Facility => ({
  id: str(r.id),
  company_id: str(r.company_id),
  lender_name: str(r.lender_name),
  logo_url: strOrNull(typeof r.logo_url === 'string' ? r.logo_url.trim() : r.logo_url),
  total_limit: num(r.total_limit),
  admin_fee_rate: num(r.admin_fee_rate),
  currency: asCurrency(r.currency),
  is_frozen: Boolean(r.is_frozen),
  freeze_reason: strOrNull(r.freeze_reason),
  frozen_at: strOrNull(r.frozen_at),
});
/** Effective usable headroom of a facility: always 0 while frozen, otherwise the unused limit (never negative). */
const effectiveAvailable = (f: Facility, utilized: number): number => (f.is_frozen ? 0 : Math.max(0, f.total_limit - utilized));
/** Signed unused limit for tables (negative = over limit); 0 while frozen. */
const displayAvailable = (f: Facility, utilized: number): number => (f.is_frozen ? 0 : f.total_limit - utilized);
const FROZEN_LABEL = 'Frozen / Under Renewal';
const IDLE_REFRESH_MS = 10 * 60 * 1000;
const mapDrawdown = (r: Row): Drawdown => ({
  id: str(r.id),
  company_id: str(r.company_id),
  facility_id: str(r.facility_id),
  grant_date: str(r.grant_date).slice(0, 10),
  principal_amount: num(r.principal_amount),
  repayment_date: str(r.repayment_date).slice(0, 10),
  repayment_amount: num(r.repayment_amount),
  is_repaid: Boolean(r.is_repaid),
  repaid_amount: num(r.repaid_amount),
  profit_rate: r.profit_rate === null || r.profit_rate === undefined || r.profit_rate === '' ? null : num(r.profit_rate),
  duration_days: r.duration_days === null || r.duration_days === undefined || r.duration_days === '' ? null : num(r.duration_days),
  notes: str(r.notes),
  created_by: strOrNull(r.created_by),
  bank_reference_no: str(r.bank_reference_no).trim(),
});
const mapVendorTransfer = (r: Row): VendorTransfer => ({
  id: str(r.id),
  drawdown_id: str(r.drawdown_id),
  company_id: str(r.company_id),
  vendor_id: strOrNull(r.vendor_id),
  vendor_name: str(r.vendor_name),
  payable_id: strOrNull(r.payable_id),
  transfer_reference_no: str(r.transfer_reference_no),
  transfer_amount: num(r.transfer_amount),
  transfer_date: strOrNull(r.transfer_date) ? str(r.transfer_date).slice(0, 10) : null,
  notes: str(r.notes),
});

/* ------------------------------------------------------------------ */
/* Individual Intermittent Financing (revolving tranches, no maturity) */
/* ------------------------------------------------------------------ */

interface IndividualFinancier {
  id: string;
  company_id: string;
  name: string;
  phone: string;
  default_profit_rate: number | null;
  currency: Currency;
  notes: string;
}

type TrancheStatus = 'active' | 'settled';

interface FundingTranche {
  id: string;
  financier_id: string;
  company_id: string;
  reference_code: string;
  principal_amount: number;
  repaid_principal: number;
  profit_rate: number;
  funding_date: string;
  accrued_profit_frozen: number;
  last_calc_date: string;
  status: TrancheStatus;
  settled_at: string | null;
  notes: string;
}

type IndividualRepaymentType = 'principal' | 'profit';

interface IndividualRepayment {
  id: string;
  financier_id: string;
  tranche_id: string | null;
  company_id: string;
  repayment_type: IndividualRepaymentType;
  amount: number;
  repayment_date: string;
  notes: string;
}

const mapFinancier = (r: Row): IndividualFinancier => ({
  id: str(r.id),
  company_id: str(r.company_id),
  name: str(r.name),
  phone: str(r.phone),
  default_profit_rate:
    r.default_profit_rate === null || r.default_profit_rate === undefined || r.default_profit_rate === '' ? null : num(r.default_profit_rate),
  currency: asCurrency(r.currency),
  notes: str(r.notes),
});
const mapTranche = (r: Row): FundingTranche => {
  const funding = str(r.funding_date).slice(0, 10);
  return {
    id: str(r.id),
    financier_id: str(r.financier_id),
    company_id: str(r.company_id),
    reference_code: str(r.reference_code),
    principal_amount: num(r.principal_amount),
    repaid_principal: num(r.repaid_principal),
    profit_rate: num(r.profit_rate),
    funding_date: funding,
    accrued_profit_frozen: num(r.accrued_profit_frozen),
    last_calc_date: str(r.last_calc_date).slice(0, 10) || funding,
    status: str(r.status).toLowerCase() === 'settled' ? 'settled' : 'active',
    settled_at: strOrNull(r.settled_at) ? str(r.settled_at).slice(0, 10) : null,
    notes: str(r.notes),
  };
};
const mapIndividualRepayment = (r: Row): IndividualRepayment => ({
  id: str(r.id),
  financier_id: str(r.financier_id),
  tranche_id: strOrNull(r.tranche_id),
  company_id: str(r.company_id),
  repayment_type: str(r.repayment_type).toLowerCase() === 'profit' ? 'profit' : 'principal',
  amount: num(r.amount),
  repayment_date: str(r.repayment_date).slice(0, 10),
  notes: str(r.notes),
});

/** Day-count basis for individual financing profit (actual / 365). */
const INDIVIDUAL_DAY_BASIS = 365;

/** Principal still outstanding on a tranche. */
const trancheRemaining = (t: FundingTranche): number =>
  t.status === 'settled' ? 0 : round2(Math.max(0, t.principal_amount - t.repaid_principal));

/** Profit accrued (not yet frozen) on the remaining principal from last_calc_date up to `asOf`. */
const trancheLiveAccrual = (t: FundingTranche, asOf: string = todayISO()): number => {
  const remaining = trancheRemaining(t);
  if (remaining <= 0) return 0;
  const days = Math.max(0, daysBetween(t.last_calc_date || t.funding_date, asOf));
  return (remaining * (t.profit_rate / 100) * days) / INDIVIDUAL_DAY_BASIS;
};

/** Total accrued profit to date = frozen profit + live accrual on the remaining principal. */
const trancheAccrued = (t: FundingTranche, asOf: string = todayISO()): number =>
  round2(t.accrued_profit_frozen + trancheLiveAccrual(t, asOf));

/** Days the tranche has been (or was) outstanding: funding date → settlement date (or today). */
const trancheElapsedDays = (t: FundingTranche, asOf: string = todayISO()): number =>
  Math.max(0, daysBetween(t.funding_date, t.status === 'settled' && t.settled_at ? t.settled_at : asOf));

/**
 * Principal repayment on a tranche:
 *  1. freeze the profit accrued from last_calc_date → repayment_date into accrued_profit_frozen,
 *  2. move last_calc_date to repayment_date,
 *  3. add the amount to repaid_principal,
 *  4. settle the tranche when repaid_principal ≥ principal_amount.
 */
function applyPrincipalRepayment(
  t: FundingTranche,
  amount: number,
  repaymentDate: string,
): Pick<FundingTranche, 'accrued_profit_frozen' | 'last_calc_date' | 'repaid_principal' | 'status' | 'settled_at'> {
  const frozen = round2(t.accrued_profit_frozen + trancheLiveAccrual(t, repaymentDate));
  const repaid = round2(t.repaid_principal + amount);
  const settled = repaid >= t.principal_amount - 0.005;
  return {
    accrued_profit_frozen: frozen,
    last_calc_date: repaymentDate,
    repaid_principal: settled ? round2(t.principal_amount) : repaid,
    status: settled ? 'settled' : 'active',
    settled_at: settled ? repaymentDate : null,
  };
}

interface FinancierSummary {
  financier: IndividualFinancier;
  trancheCount: number;
  activeCount: number;
  totalFunded: number;
  repaidPrincipal: number;
  activeRemaining: number;
  accruedToDate: number;
  repaidProfit: number;
  netUnpaidProfit: number;
}

function summarizeFinanciers(
  financiers: IndividualFinancier[],
  tranches: FundingTranche[],
  repayments: IndividualRepayment[],
  asOf: string = todayISO(),
): FinancierSummary[] {
  return financiers.map((f) => {
    const ts = tranches.filter((t) => t.financier_id === f.id);
    const accrued = round2(ts.reduce((s, t) => s + trancheAccrued(t, asOf), 0));
    const repaidProfit = round2(
      repayments.filter((r) => r.financier_id === f.id && r.repayment_type === 'profit').reduce((s, r) => s + r.amount, 0),
    );
    return {
      financier: f,
      trancheCount: ts.length,
      activeCount: ts.filter((t) => t.status === 'active').length,
      totalFunded: round2(ts.reduce((s, t) => s + t.principal_amount, 0)),
      repaidPrincipal: round2(ts.reduce((s, t) => s + Math.min(t.principal_amount, t.repaid_principal), 0)),
      activeRemaining: round2(ts.reduce((s, t) => s + trancheRemaining(t), 0)),
      accruedToDate: accrued,
      repaidProfit,
      netUnpaidProfit: round2(accrued - repaidProfit),
    };
  });
}

/* ------------------------------------------------------------------ */
/* Treasury domain helpers                                             */
/* ------------------------------------------------------------------ */

/** Outstanding balance of a drawdown (repayment value minus deductions so far). */
const drawdownRemaining = (d: Drawdown): number =>
  d.is_repaid ? 0 : round2(Math.max(0, d.repayment_amount - d.repaid_amount));

/**
 * Principal still utilized by a drawdown. Principal is released proportionally
 * as repaid_amount grows: utilized = principal × (1 − repaid / repayment).
 */
const drawdownUtilized = (d: Drawdown): number => {
  if (d.is_repaid) return 0;
  if (d.repayment_amount <= 0) return d.principal_amount;
  const ratio = Math.min(1, Math.max(0, d.repaid_amount / d.repayment_amount));
  return round2(d.principal_amount * (1 - ratio));
};

/** Effective annualised profit rate (360-day basis) implied by a drawdown. */
const impliedRate = (principal: number, repayment: number, days: number): number | null =>
  principal > 0 && days > 0 ? Math.round(((repayment - principal) / principal) * (360 / days) * 100 * 10000) / 10000 : null;

/** Returns the id of a payee with this name in the company, creating it if needed. */
async function ensurePayeeId(companyId: string, name: string, known: NamedItem[]): Promise<string> {
  const trimmed = name.trim() || 'Bank';
  const local = known.find((p) => p.name.trim().toLowerCase() === trimmed.toLowerCase());
  if (local) return local.id;
  const { data: found, error: findErr } = await supabase
    .from('payees')
    .select('id')
    .eq('company_id', companyId)
    .ilike('name', trimmed)
    .limit(1);
  if (findErr) throw findErr;
  if (found && found.length > 0) return str((found[0] as Row).id);
  const { data, error } = await supabase.from('payees').insert({ company_id: companyId, name: trimmed }).select('id').single();
  if (error) throw error;
  return str((data as Row).id);
}

/** Default category for bank financing rows in the unified payments schedule. */
const BANK_CATEGORY_NAME = 'Bank Loan Repayment';
/** Select value meaning "use Bank Loan Repayment, creating it if it doesn't exist yet". */
const AUTO_BANK_CATEGORY = '__auto_bank_category';

const findBankCategory = (categories: NamedItem[]): NamedItem | undefined =>
  categories.find((c) => c.name.trim().toLowerCase() === BANK_CATEGORY_NAME.toLowerCase());

/** Returns the id of a payment category with this name in the company, creating it if needed. */
async function ensureCategoryId(companyId: string, name: string, known: NamedItem[]): Promise<string> {
  const trimmed = name.trim();
  const local = known.find((c) => c.name.trim().toLowerCase() === trimmed.toLowerCase());
  if (local) return local.id;
  const { data: found, error: findErr } = await supabase
    .from('payment_categories')
    .select('id')
    .eq('company_id', companyId)
    .ilike('name', trimmed)
    .limit(1);
  if (findErr) throw findErr;
  if (found && found.length > 0) return str((found[0] as Row).id);
  const { data, error } = await supabase
    .from('payment_categories')
    .insert({ company_id: companyId, name: trimmed })
    .select('id')
    .single();
  if (error) throw error;
  return str((data as Row).id);
}

/** Resolves a drawdown-form category selection to a category id ('' = none). */
async function resolveDrawdownCategory(companyId: string, selection: string, known: NamedItem[]): Promise<string | null> {
  if (!selection) return null;
  if (selection === AUTO_BANK_CATEGORY) return ensureCategoryId(companyId, BANK_CATEGORY_NAME, known);
  return selection;
}

/** Category dropdown for drawdowns, defaulting to "Bank Loan Repayment". */
function DrawdownCategorySelect({
  categories,
  value,
  onChange,
}: {
  categories: NamedItem[];
  value: string;
  onChange: (v: string) => void;
}) {
  const bank = findBankCategory(categories);
  return (
    <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
      {!bank && <option value={AUTO_BANK_CATEGORY}>{BANK_CATEGORY_NAME} (will be created)</option>}
      {categories.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
      <option value="">— None —</option>
    </select>
  );
}

/** Inserts the unified-schedule payable that mirrors a facility drawdown's repayment. */
async function insertBankRepaymentPayable(
  d: Drawdown,
  facility: Facility,
  payees: NamedItem[],
  userId: string,
  categoryId: string | null,
): Promise<void> {
  const payeeId = await ensurePayeeId(d.company_id, facility.lender_name, payees);
  const paid = round2(Math.min(d.repayment_amount, d.is_repaid ? d.repayment_amount : d.repaid_amount));
  const { error } = await supabase.from('payables').insert({
    company_id: d.company_id,
    payee_id: payeeId,
    category_id: categoryId,
    due_date: d.repayment_date,
    total_amount: d.repayment_amount,
    paid_amount: paid,
    currency: facility.currency,
    description: `Facility repayment — ${facility.lender_name} (drawdown of ${fmtDate(d.grant_date)}, principal ${fmtMoney(
      d.principal_amount,
      facility.currency,
    )})`,
    status: computeStatus(d.repayment_amount, paid),
    is_recurring: false,
    recurring_interval: null,
    created_by: userId,
    drawdown_id: d.id,
    is_bank_repayment: true,
  });
  if (error) throw error;
}

/* ------------------------------------------------------------------ */
/* Shared UI primitives                                                */
/* ------------------------------------------------------------------ */

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 shadow-sm sm:py-2 sm:text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:bg-slate-100';
const labelCls = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:py-2 disabled:cursor-not-allowed disabled:opacity-50';
const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm sm:py-2 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';
const btnDangerGhost =
  'inline-flex items-center justify-center rounded-md p-2 text-slate-400 transition hover:bg-red-50 sm:p-1.5 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40';

/* ------------------------------------------------------------------ */
/* Active-form lock + auto-draft persistence                            */
/* ------------------------------------------------------------------ */

/**
 * Global count of open / edited forms ("hasUnsavedChanges"). While > 0 the dashboard
 * never auto-refreshes, and the browser warns before leaving the page.
 */
const formLockStore = (() => {
  let count = 0;
  const subs = new Set<() => void>();
  const emit = () => subs.forEach((f) => f());
  return {
    acquire(): () => void {
      count += 1;
      emit();
      let released = false;
      return () => {
        if (released) return;
        released = true;
        count -= 1;
        emit();
      };
    },
    count: () => count,
    subscribe(fn: () => void): () => void {
      subs.add(fn);
      return () => {
        subs.delete(fn);
      };
    },
  };
})();

/** Holds the form lock while `active` is true. */
function useFormLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    return formLockStore.acquire();
  }, [active]);
}

const useHasUnsavedChanges = (): boolean => useSyncExternalStore(formLockStore.subscribe, () => formLockStore.count() > 0);

const DRAFT_PREFIX = 'salaba.draft.';

/**
 * Saves a form's values to localStorage on every change and restores them when the form
 * is opened again (after a reload, crash or accidental close). Call `clear()` after a
 * successful save or an explicit Cancel. `dirty` is true once the user changed anything.
 */
function useFormDraft<T extends object>(key: string, snapshot: T, restore: (draft: T) => void, onRestored?: () => void) {
  const storageKey = DRAFT_PREFIX + key;
  const json = JSON.stringify(snapshot);
  const [baseline, setBaseline] = useState<string | null>(null);
  const [resetTick, setResetTick] = useState(0);
  const resetPending = useRef(false);
  const restoreRef = useRef(restore);
  restoreRef.current = restore;
  const restoredRef = useRef(onRestored);
  restoredRef.current = onRestored;

  // Restore once per key (runs before the baseline effect below).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { v?: T };
      if (parsed && parsed.v && typeof parsed.v === 'object') {
        restoreRef.current(parsed.v);
        restoredRef.current?.();
      }
    } catch {
      /* corrupt draft: ignore */
    }
  }, [storageKey]);

  useEffect(() => {
    if (baseline === null || resetPending.current) {
      resetPending.current = false;
      setBaseline(json);
      return;
    }
    try {
      if (json === baseline) window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, JSON.stringify({ v: JSON.parse(json) as T, at: new Date().toISOString() }));
    } catch {
      /* storage full / disabled: the form still works */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [json, storageKey, resetTick]);

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
    resetPending.current = true;
    setResetTick((t) => t + 1);
  }, [storageKey]);

  const dirty = baseline !== null && json !== baseline;
  useFormLock(dirty);
  return { dirty, clear };
}

/** "Draft auto-saved" pill with a Discard button, shown while a form has unsaved input. */
function DraftControls({ dirty, onDiscard }: { dirty: boolean; onDiscard: () => void }) {
  if (!dirty) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 py-0.5 pl-2 pr-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
      Draft auto-saved
      <button
        type="button"
        onClick={() => {
          if (window.confirm('Discard this draft and clear the form?')) onDiscard();
        }}
        className="rounded-full px-2 py-0.5 text-amber-800 hover:bg-amber-100"
      >
        Discard
      </button>
    </span>
  );
}

function Modal({
  title,
  icon,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  // An open modal is an active task: pause auto-refresh while it is open.
  useFormLock(true);
  // Modals that contain a form only close via their own Close / Cancel / Save buttons,
  // so a stray click outside (e.g. when coming back from another browser tab) or Escape
  // can never discard typed input.
  const hasForm = () => !!boxRef.current?.querySelector('form');
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !hasForm()) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 backdrop-blur-sm sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !hasForm()) onClose();
      }}
    >
      <div
        ref={boxRef}
        className={`flex max-h-[90vh] w-full flex-col ${wide ? 'max-w-4xl' : 'max-w-md'} rounded-2xl bg-white shadow-2xl`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-4">
          <h3 className="flex min-w-0 items-center gap-2 text-base font-semibold text-slate-800">
            {icon}
            {title}
          </h3>
          <button type="button" onClick={onClose} className="shrink-0 rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 sm:p-1" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">{children}</div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: PayableStatus }) {
  const styles: Record<PayableStatus, string> = {
    Paid: 'bg-emerald-100 text-emerald-700 ring-emerald-600/20',
    Partial: 'bg-sky-100 text-sky-700 ring-sky-600/20',
    Unpaid: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  };
  return (
    <span
      className={`th-status ${status === 'Paid' ? 'th-status-done' : status === 'Partial' ? 'th-status-partial' : 'th-status-pending'} inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function CountdownBadge({ dueDate, status }: { dueDate: string; status: PayableStatus }) {
  if (status === 'Paid') {
    return (
      <span className="th-status th-status-muted inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">
        <Check className="h-3 w-3" /> Settled
      </span>
    );
  }
  const days = daysBetween(todayISO(), dueDate);
  let cls = 'bg-emerald-100 text-emerald-700 ring-emerald-600/20';
  let text = `${days} days left`;
  if (days < 0) {
    cls = 'bg-red-100 text-red-700 ring-red-600/20';
    text = `Overdue ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`;
  } else if (days === 0) {
    cls = 'bg-orange-100 text-orange-700 ring-orange-600/20';
    text = 'Due Today';
  } else if (days <= 7) {
    cls = 'bg-amber-100 text-amber-700 ring-amber-600/20';
    text = `${days} day${days === 1 ? '' : 's'} left`;
  }
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}>
      {days < 0 ? <AlertTriangle className="h-3 w-3" /> : <CalendarClock className="h-3 w-3" />}
      {text}
    </span>
  );
}

function TypeBadge({ bank }: { bank: boolean }) {
  return bank ? (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
      <Landmark className="h-3 w-3" /> Bank Financing
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-500/20">
      <Wallet className="h-3 w-3" /> Operational Payable
    </span>
  );
}

function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-sm text-slate-400">
        {text}
      </td>
    </tr>
  );
}

function Footer() {
  return (
    <footer className="mt-10 flex items-center justify-center gap-2 border-t border-slate-200 py-6 text-center text-xs text-slate-500">
      <BrandLogo className="h-5 w-auto opacity-80" />
      <span>Salaba Treasury &amp; Payments Tracker · Developed by Ahmed Khalifa</span>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Root component                                                      */
/* ------------------------------------------------------------------ */

export default function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}

function AppShell() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    applyBrandHead();
  }, []);

  useEffect(() => {
    if (!IS_CONFIGURED) {
      setAuthReady(true);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setAuthReady(true);
    });
    // Supabase fires SIGNED_IN / TOKEN_REFRESHED again when the browser tab regains focus.
    // Keep the existing session object for the same user so nothing below re-mounts or
    // resets (open modals and typed input survive tab switches). Only a real sign-out or a
    // different user replaces it. The client keeps the fresh token internally either way.
    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === 'SIGNED_OUT' || !newSession) {
        setSession(null);
        return;
      }
      setSession((prev) => (prev && prev.user.id === newSession.user.id ? prev : newSession));
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (!IS_CONFIGURED) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow">
          <BrandLogo className="mx-auto mb-4 h-14 w-auto" />
          <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-red-500" />
          <h1 className="mb-2 text-lg font-semibold text-slate-800">Configuration missing</h1>
          <p className="text-sm text-slate-600">
            Set <code className="rounded bg-slate-100 px-1">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-slate-100 px-1">VITE_SUPABASE_ANON_KEY</code> in your environment, then redeploy.
          </p>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
        <BrandLogo className="h-16 w-auto opacity-90" />
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!session) return <AuthScreen />;
  return <ProfileGate session={session} />;
}

/* ------------------------------------------------------------------ */
/* Authentication                                                      */
/* ------------------------------------------------------------------ */

function AuthScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) throw err;
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } },
        });
        if (err) throw err;
        if (!data.session) {
          setInfo('Account created. Please check your email to confirm your address, then sign in.');
          setMode('signin');
        }
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900">
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
          <div className="mb-6 text-center">
            <BrandLogo className="mx-auto mb-4 h-20 w-auto" />
            <h1 className="text-xl font-bold text-slate-800">Salaba Treasury &amp; Payments Tracker</h1>
            <p className="mt-1 text-sm text-slate-500">{mode === 'signin' ? 'Sign in to your account' : 'Create a new account'}</p>
          </div>

          <div className="mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-medium">
            <button
              type="button"
              onClick={() => setMode('signin')}
              className={`rounded-md py-1.5 transition ${mode === 'signin' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`rounded-md py-1.5 transition ${mode === 'signup' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className={labelCls}>Full Name</label>
                <input className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
            )}
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </div>
            <div>
              <label className={labelCls}>Password</label>
              <input
                type="password"
                className={inputCls}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              />
            </div>

            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            {info && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</p>}

            <button type="submit" className={`${btnPrimary} w-full`} disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'signin' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
      <p className="pb-6 text-center text-xs text-slate-400">Developed by Ahmed Khalifa</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Profile loading                                                     */
/* ------------------------------------------------------------------ */

function ProfileGate({ session }: { session: Session }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const userId = session.user.id;
  const hasProfile = useRef(false);

  const loadProfile = useCallback(async () => {
    // Full-screen loader only for the very first load; later reloads are silent so the
    // dashboard (and any open form) is never unmounted.
    if (!hasProfile.current) setLoading(true);
    setError('');
    const user = sessionRef.current.user;
    const { data, error: err } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    if (data) {
      const next = mapProfile(data as Row);
      hasProfile.current = true;
      // Keep the same object when nothing changed, so the dashboard doesn't recompute.
      setProfile((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      setLoading(false);
      return;
    }
    // No profile yet (no DB trigger): try to create a default read-only profile.
    const meta = (user.user_metadata ?? {}) as Row;
    const fallback = { id: user.id, email: user.email ?? '', full_name: str(meta.full_name), role: 'Viewer' as Role };
    const { data: created, error: insErr } = await supabase.from('profiles').insert(fallback).select('*').maybeSingle();
    if (insErr || !created) {
      setError(
        insErr
          ? `Your profile could not be created automatically (${insErr.message}). Please ask an administrator.`
          : 'Your profile was not found. Please ask an administrator.',
      );
    } else {
      hasProfile.current = true;
      setProfile(mapProfile(created as Row));
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  if (loading && !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-6 text-center shadow">
          <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
          <p className="mb-4 text-sm text-slate-700">{error || 'Profile unavailable.'}</p>
          <div className="flex justify-center gap-2">
            <button type="button" className={btnSecondary} onClick={() => void loadProfile()}>
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
            <button type="button" className={btnSecondary} onClick={() => void supabase.auth.signOut()}>
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return <Dashboard session={session} profile={profile} reloadProfile={loadProfile} />;
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Notifications bell (Arabic / RTL)                                   */
/* Rows are created by the database (sql/notifications.sql):           */
/*   new_financing / repayment  -> triggers on facility_drawdowns      */
/*   overdue                    -> treasury_check_overdue() (pg_cron)  */
/* ------------------------------------------------------------------ */

type NotificationType = 'new_financing' | 'repayment' | 'overdue';
type NotificationFilter = 'all' | 'unread';

interface TreasuryNotification {
  id: string;
  company_id: string;
  type: NotificationType;
  title: string;
  body: string;
  drawdown_id: string | null;
  bank_name: string;
  financing_no: string;
  currency: string;
  total_amount: number | null;
  paid_amount: number | null;
  remaining_amount: number | null;
  payment_kind: 'full' | 'partial' | null;
  days_overdue: number | null;
  installment_amount: number | null;
  due_date: string | null;
  resolved_at: string | null;
  event_at: string;
  is_read: boolean;
}

const NOTIF_VIEW = 'treasury_notifications_v';
const NOTIF_READS = 'treasury_notification_reads';
const NOTIF_LIMIT = 50;
/** Arabic text with Latin digits: clearer for amounts and reference numbers. */
const AR_LOCALE = 'ar-SA-u-nu-latn';

const numOrNull = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : num(v));
const asNotifType = (v: unknown): NotificationType =>
  v === 'repayment' || v === 'overdue' ? v : 'new_financing';

const mapNotification = (r: Row): TreasuryNotification => ({
  id: str(r.id),
  company_id: str(r.company_id),
  type: asNotifType(r.type),
  title: str(r.title),
  body: str(r.body),
  drawdown_id: strOrNull(r.drawdown_id),
  bank_name: str(r.bank_name),
  financing_no: str(r.financing_no),
  currency: str(r.currency) || 'SAR',
  total_amount: numOrNull(r.total_amount),
  paid_amount: numOrNull(r.paid_amount),
  remaining_amount: numOrNull(r.remaining_amount),
  payment_kind: r.payment_kind === 'full' || r.payment_kind === 'partial' ? r.payment_kind : null,
  days_overdue: numOrNull(r.days_overdue),
  installment_amount: numOrNull(r.installment_amount),
  due_date: strOrNull(r.due_date) ? str(r.due_date).slice(0, 10) : null,
  resolved_at: strOrNull(r.resolved_at),
  event_at: str(r.event_at || r.created_at),
  is_read: Boolean(r.is_read),
});

const arMoneyCache = new Map<string, Intl.NumberFormat>();
/** e.g. "1,250,000.00 ر.س." — Arabic currency symbol, Latin digits, 2 decimals. */
const fmtArMoney = (amount: number | null, currency: string): string => {
  const cur = currency || 'SAR';
  let f = arMoneyCache.get(cur);
  if (!f) {
    try {
      f = new Intl.NumberFormat(AR_LOCALE, { style: 'currency', currency: cur, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    } catch {
      f = new Intl.NumberFormat(AR_LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    arMoneyCache.set(cur, f);
  }
  return f.format(amount ?? 0);
};
const fmtArDate = (iso: string | null): string =>
  iso ? new Intl.DateTimeFormat(AR_LOCALE, { year: 'numeric', month: 'short', day: 'numeric' }).format(parseISODate(iso)) : '—';
const arRelTime = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' });
const fmtArRelative = (ts: string): string => {
  const t = new Date(ts).getTime();
  if (!Number.isFinite(t)) return '';
  const sec = Math.round((t - Date.now()) / 1000);
  const abs = Math.abs(sec);
  if (abs < 60) return 'الآن';
  if (abs < 3600) return arRelTime.format(Math.round(sec / 60), 'minute');
  if (abs < 86_400) return arRelTime.format(Math.round(sec / 3600), 'hour');
  if (abs < 30 * 86_400) return arRelTime.format(Math.round(sec / 86_400), 'day');
  return new Intl.DateTimeFormat(AR_LOCALE, { dateStyle: 'medium' }).format(new Date(t));
};
const arDays = (n: number): string => (n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n >= 3 && n <= 10 ? `${n} أيام` : `${n} يوماً`);

/** Icon + colours per notification type (distinct for each of the three cases). */
const NOTIF_STYLE: Record<NotificationType, { label: string; icon: ReactNode; chip: string; ring: string; bar: string }> = {
  new_financing: {
    label: 'تمويل جديد',
    icon: <Landmark className="h-4 w-4" />,
    chip: 'bg-sky-100 text-sky-700',
    ring: 'ring-sky-200',
    bar: 'bg-sky-500',
  },
  repayment: {
    label: 'سداد',
    icon: <CircleDollarSign className="h-4 w-4" />,
    chip: 'bg-emerald-100 text-emerald-700',
    ring: 'ring-emerald-200',
    bar: 'bg-emerald-500',
  },
  overdue: {
    label: 'تأخر سداد',
    icon: <AlertTriangle className="h-4 w-4" />,
    chip: 'bg-red-100 text-red-700',
    ring: 'ring-red-200',
    bar: 'bg-red-500',
  },
};

const isMissingRelation = (msg: string): boolean => /does not exist|schema cache|could not find/i.test(msg);

/** Data + realtime for the bell of one company. */
function useTreasuryNotifications(companyId: string | null, userId: string) {
  const [items, setItems] = useState<TreasuryNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!companyId) {
      setItems([]);
      setUnread(0);
      return;
    }
    setLoading(true);
    const [list, count] = await Promise.all([
      supabase.from(NOTIF_VIEW).select('*').eq('company_id', companyId).order('event_at', { ascending: false }).limit(NOTIF_LIMIT),
      supabase.from(NOTIF_VIEW).select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('is_read', false),
    ]);
    setLoading(false);
    const err = list.error ?? count.error;
    if (err) {
      if (isMissingRelation(err.message)) setUnavailable(true);
      else setError(err.message);
      return;
    }
    setUnavailable(false);
    setError(null);
    setItems(((list.data ?? []) as Row[]).map(mapNotification));
    setUnread(count.count ?? 0);
  }, [companyId]);

  // Initial load + overdue check (idempotent; also runs daily via pg_cron).
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (companyId) {
        const { error: rpcErr } = await supabase.rpc('treasury_check_overdue');
        if (rpcErr && !isMissingRelation(rpcErr.message)) console.warn('treasury_check_overdue:', rpcErr.message);
      }
      if (!cancelled) await load();
    })();
    return () => {
      cancelled = true;
    };
  }, [companyId, load]);

  // Realtime: any insert/update for this company refreshes the bell instantly.
  useEffect(() => {
    if (!companyId || unavailable) return;
    const channel = supabase
      .channel(`treasury-notifications-${companyId}-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'treasury_notifications', filter: `company_id=eq.${companyId}` },
        () => void load(),
      )
      .subscribe();
    // Fallback poll (every 2 min, visible tab only) in case Realtime is disabled on the project.
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, 120_000);
    return () => {
      window.clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [companyId, userId, unavailable, load]);

  const markRead = useCallback(
    async (n: TreasuryNotification) => {
      if (n.is_read) return;
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      const { error: e } = await supabase
        .from(NOTIF_READS)
        .upsert({ notification_id: n.id, user_id: userId }, { onConflict: 'notification_id,user_id', ignoreDuplicates: true });
      if (e) void load();
    },
    [userId, load],
  );

  const markAllRead = useCallback(async () => {
    if (!companyId) return;
    setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
    setUnread(0);
    const { error: e } = await supabase.rpc('treasury_mark_all_read', { p_company: companyId });
    if (e) {
      setError(e.message);
      void load();
    }
  }, [companyId, load]);

  return { items, unread, loading, unavailable, error, reload: load, markRead, markAllRead };
}

type NotificationsState = ReturnType<typeof useTreasuryNotifications>;

function NotificationDetails({ n }: { n: TreasuryNotification }) {
  const row = (label: string, value: ReactNode, strong = false) => (
    <span className="inline-flex items-baseline gap-1">
      <span className="text-slate-500">{label}:</span>
      <span className={`tabular-nums ${strong ? 'font-bold text-slate-800' : 'font-semibold text-slate-700'}`}>{value}</span>
    </span>
  );
  if (n.type === 'new_financing') {
    return (
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
        {row('البنك', n.bank_name || '—')}
        {row('رقم التمويل', <bdi>{n.financing_no || '—'}</bdi>)}
        {row('المبلغ الإجمالي', fmtArMoney(n.total_amount, n.currency), true)}
      </div>
    );
  }
  if (n.type === 'repayment') {
    const full = n.payment_kind === 'full';
    return (
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${full ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
          {full ? 'سداد كلي' : 'سداد جزئي'}
        </span>
        {row('رقم التمويل', <bdi>{n.financing_no || '—'}</bdi>)}
        {row('المبلغ المسدد', fmtArMoney(n.paid_amount, n.currency), true)}
        {row('المتبقي', fmtArMoney(n.remaining_amount, n.currency))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
      {row('رقم التمويل', <bdi>{n.financing_no || '—'}</bdi>)}
      {row('التأخير', <span className="text-red-700">{arDays(n.days_overdue ?? 0)}</span>, true)}
      {row('القسط المستحق', fmtArMoney(n.installment_amount, n.currency), true)}
      {n.resolved_at && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">تمت التسوية</span>}
    </div>
  );
}

function NotificationsBell({
  state,
  onOpenFinancing,
}: {
  state: NotificationsState;
  onOpenFinancing: (drawdownId: string) => void;
}) {
  const { items, unread, loading, unavailable, error, reload, markRead, markAllRead } = state;
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const shown = filter === 'unread' ? items.filter((n) => !n.is_read) : items;
  const urgent = items.some((n) => n.type === 'overdue' && !n.is_read && !n.resolved_at);
  const badge = unread > 99 ? '99+' : String(unread);

  const onItem = (n: TreasuryNotification) => {
    void markRead(n);
    if (n.drawdown_id) {
      setOpen(false);
      onOpenFinancing(n.drawdown_id);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        className={`${btnSecondary} relative`}
        onClick={() => {
          setOpen((o) => !o);
          if (!open) void reload();
        }}
        title="الإشعارات"
        aria-label={`الإشعارات${unread ? ` — ${unread} غير مقروء` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {urgent ? <BellRing className="h-4 w-4 text-red-600" /> : <Bell className="h-4 w-4" />}
        {unread > 0 && (
          <span
            className={`absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums leading-none text-white ring-2 ring-white ${
              urgent ? 'animate-pulse bg-red-600' : 'bg-indigo-600'
            }`}
          >
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div
          dir="rtl"
          lang="ar"
          role="dialog"
          aria-label="الإشعارات"
          className="fixed inset-x-2 top-16 z-40 flex max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-right shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[26rem]"
          style={{ fontFamily: "'Segoe UI', Tahoma, 'Noto Sans Arabic', system-ui, sans-serif" }}
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-slate-500" />
              <h3 className="text-sm font-bold text-slate-800">الإشعارات</h3>
              {unread > 0 && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold tabular-nums text-indigo-700">{unread} غير مقروء</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={unread === 0 || unavailable}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent"
            >
              <CheckCheck className="h-4 w-4" /> تحديد الكل كمقروء
            </button>
          </div>

          <div className="flex items-center gap-1 border-b border-slate-100 px-4 py-2">
            {(['all', 'unread'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  filter === f ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f === 'all' ? 'الكل' : `غير مقروء${unread ? ` (${unread})` : ''}`}
              </button>
            ))}
            {loading && <Loader2 className="mr-auto h-4 w-4 animate-spin text-slate-400" />}
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain">
            {unavailable ? (
              <div className="p-6 text-center text-sm text-amber-800">
                نظام الإشعارات غير مفعّل بعد في قاعدة البيانات. شغّل الملف <bdi className="font-mono text-xs">sql/notifications.sql</bdi> في Supabase.
              </div>
            ) : error ? (
              <div className="p-6 text-center text-sm text-red-700">تعذّر تحميل الإشعارات: {error}</div>
            ) : shown.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-slate-500">
                <CheckCircle2 className="h-8 w-8 text-slate-300" />
                {filter === 'unread' ? 'لا توجد إشعارات غير مقروءة' : 'لا توجد إشعارات بعد'}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {shown.map((n) => {
                  const s = NOTIF_STYLE[n.type];
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => onItem(n)}
                        className={`relative flex w-full items-start gap-3 px-4 py-3 text-right transition hover:bg-slate-50 ${n.is_read ? '' : 'bg-indigo-50/40'}`}
                      >
                        <span className={`absolute inset-y-0 right-0 w-1 ${n.is_read ? 'bg-transparent' : s.bar}`} aria-hidden />
                        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ${s.chip} ${s.ring}`}>{s.icon}</span>
                        <span className="min-w-0 flex-1 space-y-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className={`truncate text-sm ${n.is_read ? 'font-semibold text-slate-700' : 'font-bold text-slate-900'}`}>{n.title}</span>
                            <span className="shrink-0 text-[11px] text-slate-400">{fmtArRelative(n.event_at)}</span>
                          </span>
                          {n.bank_name && n.type !== 'new_financing' && <span className="block truncate text-xs text-slate-500">{n.bank_name}</span>}
                          <NotificationDetails n={n} />
                        </span>
                        {!n.is_read && <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${s.bar}`} aria-label="غير مقروء" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
            <span className="flex items-center gap-3">
              {(Object.keys(NOTIF_STYLE) as NotificationType[]).map((t) => (
                <span key={t} className="inline-flex items-center gap-1">
                  <span className={`h-2 w-2 rounded-full ${NOTIF_STYLE[t].bar}`} />
                  {NOTIF_STYLE[t].label}
                </span>
              ))}
            </span>
            <span>آخر {NOTIF_LIMIT} إشعار</span>
          </div>
        </div>
      )}
    </div>
  );
}

/** Financing details opened from a notification (deep link: #financing/<drawdown id>). */
function FinancingDetailsModal({
  drawdownId,
  drawdowns,
  facilities,
  onClose,
}: {
  drawdownId: string;
  drawdowns: Drawdown[];
  facilities: Facility[];
  onClose: () => void;
}) {
  const d = drawdowns.find((x) => x.id === drawdownId) ?? null;
  const f = d ? facilities.find((x) => x.id === d.facility_id) ?? null : null;
  const [history, setHistory] = useState<TreasuryNotification[]>([]);

  useEffect(() => {
    let cancelled = false;
    void supabase
      .from(NOTIF_VIEW)
      .select('*')
      .eq('drawdown_id', drawdownId)
      .order('event_at', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        if (!cancelled) setHistory(((data ?? []) as Row[]).map(mapNotification));
      });
    return () => {
      cancelled = true;
    };
  }, [drawdownId]);

  const cur = f?.currency ?? 'SAR';
  const today = todayISO();
  const remaining = d ? drawdownRemaining(d) : 0;
  const overdueDays = d && !d.is_repaid && remaining > 0 && d.repayment_date < today ? daysBetween(d.repayment_date, today) : 0;
  const status = !d ? '' : d.is_repaid ? 'مسدد بالكامل' : overdueDays > 0 ? `متأخر ${arDays(overdueDays)}` : d.repaid_amount > 0 ? 'مسدد جزئياً' : 'قائم';
  const statusCls = !d
    ? ''
    : d.is_repaid
      ? 'bg-emerald-100 text-emerald-700'
      : overdueDays > 0
        ? 'bg-red-100 text-red-700'
        : d.repaid_amount > 0
          ? 'bg-sky-100 text-sky-700'
          : 'bg-slate-100 text-slate-700';

  const cell = (label: string, value: ReactNode, strong = false) => (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className={`mt-0.5 tabular-nums ${strong ? 'text-base font-bold text-slate-900' : 'text-sm font-semibold text-slate-800'}`}>{value}</p>
    </div>
  );

  return (
    <Modal title="تفاصيل التمويل" icon={<Landmark className="h-5 w-5 text-indigo-600" />} onClose={onClose} wide>
      <div dir="rtl" lang="ar" className="space-y-4 text-right">
        {!d ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            لم يتم العثور على هذا التمويل في الشركة المحددة (ربما حُذف أو يتبع شركة أخرى).
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              {f && <BankBadge name={f.lender_name} logoUrl={f.logo_url} size="md" showName={false} />}
              <div className="min-w-0">
                <p className="text-base font-bold text-slate-900">{f?.lender_name ?? 'Bank'}</p>
                <p className="text-xs text-slate-500">
                  رقم التمويل: <bdi className="font-semibold text-slate-700">{drawdownBankRef(d) || d.id.slice(0, 8).toUpperCase()}</bdi>
                </p>
              </div>
              <span className={`mr-auto rounded-full px-3 py-1 text-xs font-bold ${statusCls}`}>{status}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {cell('مبلغ التمويل (الأصل)', fmtArMoney(d.principal_amount, cur), true)}
              {cell('مبلغ السداد المستحق', fmtArMoney(d.repayment_amount, cur))}
              {cell('المسدد حتى الآن', fmtArMoney(d.is_repaid ? d.repayment_amount : d.repaid_amount, cur))}
              {cell('المتبقي', <span className={remaining > 0 ? 'text-slate-900' : 'text-emerald-700'}>{fmtArMoney(remaining, cur)}</span>, true)}
              {cell('تاريخ المنح', fmtArDate(d.grant_date))}
              {cell('تاريخ الاستحقاق', <span className={overdueDays > 0 ? 'text-red-700' : ''}>{fmtArDate(d.repayment_date)}</span>)}
            </div>

            {d.notes && parseDrawdownNotes(d.notes).text && (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600" dir="auto">
                {parseDrawdownNotes(d.notes).text}
              </p>
            )}
          </>
        )}

        <div>
          <h4 className="mb-2 text-sm font-bold text-slate-700">سجل الإشعارات لهذا التمويل</h4>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">لا توجد إشعارات مسجلة.</p>
          ) : (
            <ul className="space-y-2">
              {history.map((n) => {
                const s = NOTIF_STYLE[n.type];
                return (
                  <li key={n.id} className="flex items-start gap-2 rounded-lg border border-slate-100 px-3 py-2">
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${s.chip}`}>{s.icon}</span>
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800">{n.title}</span>
                        <span className="text-[11px] text-slate-400">{fmtArRelative(n.event_at)}</span>
                      </span>
                      <NotificationDetails n={n} />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <p className="text-[11px] text-slate-400">يمكنك متابعة التمويل وتعديله من تبويب Credit Facilities &amp; Drawdowns.</p>
      </div>
    </Modal>
  );
}

const FINANCING_HASH = /^#financing\/([\w-]+)$/;
const readFinancingHash = (): string | null => FINANCING_HASH.exec(window.location.hash)?.[1] ?? null;

function Dashboard({
  session,
  profile,
  reloadProfile,
}: {
  session: Session;
  profile: Profile;
  reloadProfile: () => Promise<void>;
}) {
  const isAdmin = profile.role === 'Admin';
  const isExecutive = profile.role === 'Executive';
  /** Admin and Executive see every company and can use the company switcher. */
  const multiCompany = isAdmin || isExecutive;
  const canWrite = profile.role === 'Admin' || profile.role === 'Finance';
  const userId = session.user.id;

  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(profile.company_id);
  const [tab, setTab] = useState<'payables' | 'facilities' | 'individual'>('payables');
  const [showAdmin, setShowAdmin] = useState(false);
  const [showCharts, setShowCharts] = useState(false);
  /** Financing (drawdown) opened from a notification; mirrored in the URL hash. */
  const [financingId, setFinancingId] = useState<string | null>(() => readFinancingHash());

  const [payees, setPayees] = useState<NamedItem[]>([]);
  const [categories, setCategories] = useState<NamedItem[]>([]);
  const [payables, setPayables] = useState<Payable[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [drawdowns, setDrawdowns] = useState<Drawdown[]>([]);
  const [vendorTransfers, setVendorTransfers] = useState<VendorTransfer[]>([]);
  const [financiers, setFinanciers] = useState<IndividualFinancier[]>([]);
  const [tranches, setTranches] = useState<FundingTranche[]>([]);
  const [indRepayments, setIndRepayments] = useState<IndividualRepayment[]>([]);
  const [loading, setLoading] = useState(false);

  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'error' } | null>(null);
  const notify: Notify = useCallback((message, kind = 'success') => setToast({ message, kind }), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  /* Companies */
  const loadCompanies = useCallback(async () => {
    let query = supabase.from('companies').select('*').order('name');
    if (!multiCompany) {
      if (!profile.company_id) {
        setCompanies([]);
        return;
      }
      query = query.eq('id', profile.company_id);
    }
    const { data, error } = await query;
    if (error) {
      notify(`Failed to load companies: ${error.message}`, 'error');
      return;
    }
    setCompanies(((data ?? []) as Row[]).map(mapCompany));
  }, [multiCompany, profile.company_id, notify]);

  useEffect(() => {
    void loadCompanies();
  }, [loadCompanies]);

  // Keep the selected company valid.
  useEffect(() => {
    if (!multiCompany) {
      setCompanyId(profile.company_id);
      return;
    }
    if (companies.length === 0) return;
    setCompanyId((current) => {
      if (current && companies.some((c) => c.id === current)) return current;
      // Prefer the user's own company (if any), otherwise the first one.
      return companies.find((c) => c.id === profile.company_id)?.id ?? companies[0].id;
    });
  }, [companies, multiCompany, profile.company_id]);

  /* Company data */
  const loadData = useCallback(async () => {
    if (!companyId) {
      setPayees([]);
      setCategories([]);
      setPayables([]);
      setFacilities([]);
      setDrawdowns([]);
      setVendorTransfers([]);
      setFinanciers([]);
      setTranches([]);
      setIndRepayments([]);
      return;
    }
    setLoading(true);
    const [pe, ca, pa, fa, dd, fi, tr, ir, vt] = await Promise.all([
      supabase.from('payees').select('*').eq('company_id', companyId).order('name'),
      supabase.from('payment_categories').select('*').eq('company_id', companyId).order('name'),
      supabase.from('payables').select('*').eq('company_id', companyId).order('due_date', { ascending: true }),
      supabase.from('credit_facilities').select('*').eq('company_id', companyId).order('lender_name'),
      supabase.from('facility_drawdowns').select('*').eq('company_id', companyId).order('grant_date', { ascending: true }),
      supabase.from('individual_financiers').select('*').eq('company_id', companyId).order('name'),
      supabase.from('individual_funding_tranches').select('*').eq('company_id', companyId).order('funding_date', { ascending: true }),
      supabase.from('individual_repayments').select('*').eq('company_id', companyId).order('repayment_date', { ascending: true }),
      supabase.from('drawdown_vendor_transfers').select('*').eq('company_id', companyId).order('created_at', { ascending: true }),
    ]);
    if (vt.error && !/does not exist|schema cache/i.test(vt.error.message)) {
      notify(`Failed to load vendor transfers: ${vt.error.message}`, 'error');
    }
    const firstError = [pe.error, ca.error, pa.error, fa.error, dd.error].find((e) => e);
    if (firstError) notify(`Failed to load data: ${firstError.message}`, 'error');
    const indError = [fi.error, tr.error, ir.error].find((e) => e);
    if (indError && !firstError) notify(`Failed to load individual financing data: ${indError.message}`, 'error');
    setPayees(((pe.data ?? []) as Row[]).map(mapNamed));
    setCategories(((ca.data ?? []) as Row[]).map(mapNamed));
    setPayables(((pa.data ?? []) as Row[]).map(mapPayable));
    setFacilities(((fa.data ?? []) as Row[]).map(mapFacility));
    setDrawdowns(((dd.data ?? []) as Row[]).map(mapDrawdown));
    setVendorTransfers(((vt.data ?? []) as Row[]).map(mapVendorTransfer));
    setFinanciers(((fi.data ?? []) as Row[]).map(mapFinancier));
    setTranches(((tr.data ?? []) as Row[]).map(mapTranche));
    setIndRepayments(((ir.data ?? []) as Row[]).map(mapIndividualRepayment));
    setLoading(false);
  }, [companyId, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  /* Idle refresh: silently re-fetch data only after 10 minutes without mouse / keyboard
     activity, while the page is visible and no form or modal is open. Switching browser
     tabs never triggers a refresh. */
  const hasUnsavedChanges = useHasUnsavedChanges();
  const loadDataRef = useRef(loadData);
  loadDataRef.current = loadData;
  useEffect(() => {
    let lastActivity = Date.now();
    let lastRefresh = Date.now();
    const mark = () => {
      lastActivity = Date.now();
    };
    const events: (keyof WindowEventMap)[] = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, mark, { passive: true }));
    const timer = window.setInterval(() => {
      const now = Date.now();
      if (document.visibilityState !== 'visible') return;
      if (formLockStore.count() > 0) return;
      if (now - lastActivity < IDLE_REFRESH_MS || now - lastRefresh < IDLE_REFRESH_MS) return;
      lastRefresh = now;
      void loadDataRef.current();
    }, 30_000);
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, mark));
      window.clearInterval(timer);
    };
  }, []);

  // Browser-level safety net: warn before closing / reloading the page with unsaved input.
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedChanges]);

  /* KPI calculations (consolidated in SAR equivalent) */
  const utilizedByFacility = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drawdowns) {
      const used = drawdownUtilized(d);
      if (used > 0) map.set(d.facility_id, (map.get(d.facility_id) ?? 0) + used);
    }
    return map;
  }, [drawdowns]);

  const kpis = useMemo(() => {
    // Frozen facilities (contract under renewal/review) contribute zero usable liquidity.
    const availableCredit = facilities.reduce((sum, f) => sum + toSAR(effectiveAvailable(f, utilizedByFacility.get(f.id) ?? 0), f.currency), 0);
    const frozen = facilities.filter((f) => f.is_frozen);
    const frozenHeadroom = frozen.reduce(
      (sum, f) => sum + toSAR(Math.max(0, f.total_limit - (utilizedByFacility.get(f.id) ?? 0)), f.currency),
      0,
    );
    const horizon = addDays(todayISO(), 30);
    const due = payables.filter((p) => p.status !== 'Paid' && p.due_date <= horizon);
    const upcoming = due.reduce((sum, p) => sum + toSAR(Math.max(0, p.total_amount - p.paid_amount), p.currency), 0);
    const overdueCount = due.filter((p) => p.due_date < todayISO()).length;
    const totalLimit = facilities.reduce((sum, f) => sum + toSAR(f.total_limit, f.currency), 0);
    const totalUtilized = facilities.reduce((sum, f) => sum + toSAR(utilizedByFacility.get(f.id) ?? 0, f.currency), 0);
    const fMap = new Map(facilities.map((f) => [f.id, f]));
    const wr = computeWeightedRate(drawdowns, fMap);
    // Individual intermittent financing (SAR equivalent, accrued to today)
    let individualPrincipal = 0;
    let individualNetProfit = 0;
    for (const s of summarizeFinanciers(financiers, tranches, indRepayments)) {
      individualPrincipal += toSAR(s.activeRemaining, s.financier.currency);
      individualNetProfit += toSAR(s.netUnpaidProfit, s.financier.currency);
    }
    return {
      availableCredit,
      upcoming,
      coverage: availableCredit - upcoming,
      dueCount: due.length,
      overdueCount,
      totalLimit,
      totalUtilized,
      utilizationPct: totalLimit > 0 ? (totalUtilized / totalLimit) * 100 : 0,
      weightedRate: wr ? wr.rate : null,
      weightedCount: wr ? wr.count : 0,
      individualPrincipal,
      individualNetProfit,
      individualActiveTranches: tranches.filter((t) => t.status === 'active').length,
      individualFinanciers: financiers.length,
      frozenCount: frozen.length,
      frozenHeadroom,
    };
  }, [facilities, payables, drawdowns, utilizedByFacility, financiers, tranches, indRepayments]);

  const execSummary: ExecSummary = {
    availableCredit: kpis.availableCredit,
    upcoming: kpis.upcoming,
    coverage: kpis.coverage,
    weightedRate: kpis.weightedRate,
    utilizationPct: kpis.utilizationPct,
    individualPrincipal: kpis.individualPrincipal,
    individualNetProfit: kpis.individualNetProfit,
    individualActiveTranches: kpis.individualActiveTranches,
    individualFinanciers: kpis.individualFinanciers,
  };

  const payeeNameMap = useMemo(() => new Map(payees.map((p) => [p.id, p.name])), [payees]);
  const currentCompany = companies.find((c) => c.id === companyId) ?? null;

  const notifications = useTreasuryNotifications(companyId, userId);
  const openFinancing = useCallback((drawdownId: string) => {
    setTab('facilities');
    setFinancingId(drawdownId);
    if (window.location.hash !== `#financing/${drawdownId}`) window.history.replaceState(null, '', `#financing/${drawdownId}`);
  }, []);
  const closeFinancing = useCallback(() => {
    setFinancingId(null);
    if (readFinancingHash()) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);
  useEffect(() => {
    const onHash = () => setFinancingId(readFinancingHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      {/* Header */}
      <header className="th-header sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="th-header-inner flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="th-brand flex min-w-0 items-center gap-3">
            <BrandLogo className="h-9 w-auto shrink-0 sm:h-10" />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold leading-tight text-slate-800 sm:text-base">Salaba Treasury &amp; Payments Tracker</h1>
              <p className="flex items-center gap-1.5 truncate text-xs text-slate-500">
                <span className="truncate">{currentCompany ? currentCompany.name : 'No company selected'}</span>
                {isExecutive && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800 ring-1 ring-inset ring-amber-300 sm:hidden">
                    <Crown className="h-2.5 w-2.5" /> Executive
                  </span>
                )}
              </p>
            </div>
          </div>

          <ThemeToggleButton />

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="th-company relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Building2 className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                className={`${inputCls} appearance-none pl-8 pr-8`}
                value={companyId ?? ''}
                onChange={(e) => setCompanyId(e.target.value || null)}
                disabled={!multiCompany}
                title={multiCompany ? 'Switch company' : 'Your assigned company'}
              >
                {companies.length === 0 && <option value="">No company</option>}
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.code ? ` (${c.code})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>

            {companyId && (
              <button
                type="button"
                onClick={() => setShowCharts(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-violet-700 sm:px-4 sm:py-2"
                title="Visual Analytics"
              >
                <BarChart3 className="h-4 w-4" />
                <span className="hidden sm:inline">Visual Analytics</span>
                <span className="sm:hidden">Charts</span>
              </button>
            )}

            <ThemeSwitcher />

            {companyId && <NotificationsBell state={notifications} onOpenFinancing={openFinancing} />}

            <button type="button" className={btnSecondary} onClick={() => void loadData()} title="Refresh">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {isAdmin && (
              <button type="button" className={btnSecondary} onClick={() => setShowAdmin(true)}>
                <Shield className="h-4 w-4" /> Admin
              </button>
            )}

            <div className="hidden text-right sm:block">
              <p className="max-w-[180px] truncate text-sm font-medium leading-tight">{profile.full_name || profile.email}</p>
              {isExecutive ? (
                <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-100 to-yellow-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-800 ring-1 ring-inset ring-amber-300">
                  <Crown className="h-3 w-3" /> Executive
                </span>
              ) : (
                <p className="text-xs text-slate-500">{profile.role}</p>
              )}
            </div>
            <button type="button" className={btnSecondary} onClick={() => void supabase.auth.signOut()} title="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="w-full flex-1 px-4 py-4 sm:px-6 sm:py-6">
        {!companyId ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-800">
            {isAdmin
              ? 'No companies exist yet. Open the Admin panel to create the first company.'
              : isExecutive
                ? 'No companies are available to your account yet. Please ask an administrator to create a company or check access policies.'
                : 'Your account is not assigned to a company yet. Please contact an administrator.'}
          </div>
        ) : (
          <>
            {!canWrite && !isExecutive && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-800">
                <Shield className="h-4 w-4" /> Read-only access (Viewer role).
              </div>
            )}

            <KpiBar {...kpis} />

            <InsightsPanel
              key={isExecutive ? 'exec' : 'std'}
              defaultOpen={isExecutive}
              payables={payables}
              facilities={facilities}
              drawdowns={drawdowns}
              utilizedByFacility={utilizedByFacility}
              availableCreditSAR={kpis.availableCredit}
              payeeName={payeeNameMap}
            />

            <div className="th-tabs -mx-4 mb-4 mt-6 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-slate-200 px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
              <TabButton active={tab === 'payables'} onClick={() => setTab('payables')} icon={<Wallet className="h-4 w-4" />}>
                All Payments &amp; Bank Repayments
              </TabButton>
              <TabButton active={tab === 'facilities'} onClick={() => setTab('facilities')} icon={<Landmark className="h-4 w-4" />}>
                Credit Facilities &amp; Drawdowns
              </TabButton>
              <TabButton active={tab === 'individual'} onClick={() => setTab('individual')} icon={<Users className="h-4 w-4" />}>
                Individual Financing (Revolving)
              </TabButton>
            </div>

            {tab === 'individual' ? (
              <IndividualFinancingTab
                companyName={currentCompany?.name ?? 'Company'}
                companyId={companyId}
                canWrite={canWrite}
                financiers={financiers}
                tranches={tranches}
                repayments={indRepayments}
                reload={loadData}
                notify={notify}
              />
            ) : tab === 'payables' ? (
              <PayablesTab
                companyName={currentCompany?.name ?? 'Company'}
                execSummary={execSummary}
                companyId={companyId}
                userId={userId}
                canWrite={canWrite}
                payees={payees}
                categories={categories}
                payables={payables}
                facilities={facilities}
                drawdowns={drawdowns}
                reload={loadData}
                notify={notify}
              />
            ) : (
              <FacilitiesTab
                companyName={currentCompany?.name ?? 'Company'}
                companyId={companyId}
                userId={userId}
                canWrite={canWrite}
                facilities={facilities}
                drawdowns={drawdowns}
                vendorTransfers={vendorTransfers}
                payables={payables}
                payees={payees}
                categories={categories}
                utilizedByFacility={utilizedByFacility}
                reload={loadData}
                notify={notify}
              />
            )}
          </>
        )}
      </main>

      <Footer />

      {showCharts && companyId && (
        <VisualAnalyticsModal
          companyName={currentCompany?.name ?? 'Company'}
          facilities={facilities}
          utilizedByFacility={utilizedByFacility}
          payables={payables}
          categoryName={new Map(categories.map((c) => [c.id, c.name]))}
          onClose={() => setShowCharts(false)}
        />
      )}

      {financingId && companyId && (
        <FinancingDetailsModal drawdownId={financingId} drawdowns={drawdowns} facilities={facilities} onClose={closeFinancing} />
      )}

      {showAdmin && isAdmin && (
        <AdminPanel
          companies={companies}
          currentUserId={userId}
          onClose={() => setShowAdmin(false)}
          onCompaniesChanged={loadCompanies}
          onProfilesChanged={reloadProfile}
          notify={notify}
        />
      )}

      {toast && (
        <div
          className={`fixed bottom-4 left-4 right-4 z-[60] flex items-start gap-2 sm:bottom-5 sm:left-auto sm:right-5 sm:max-w-sm rounded-xl px-4 py-3 text-sm text-white shadow-xl ${
            toast.kind === 'error' ? 'bg-red-600' : 'bg-emerald-600'
          }`}
        >
          {toast.kind === 'error' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span className="flex-1">{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} className="opacity-80 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-active={active}
      aria-current={active ? 'page' : undefined}
      className={`th-tab -mb-px inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm sm:py-2.5 font-semibold transition ${
        active ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-700'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* KPI bar                                                             */
/* ------------------------------------------------------------------ */

function KpiBar({
  availableCredit,
  upcoming,
  coverage,
  dueCount,
  overdueCount,
  totalLimit,
  totalUtilized,
  utilizationPct,
  weightedRate,
  weightedCount,
  individualPrincipal,
  individualNetProfit,
  individualActiveTranches,
  individualFinanciers,
  frozenCount,
  frozenHeadroom,
}: {
  availableCredit: number;
  upcoming: number;
  coverage: number;
  dueCount: number;
  overdueCount: number;
  totalLimit: number;
  totalUtilized: number;
  utilizationPct: number;
  weightedRate: number | null;
  weightedCount: number;
  individualPrincipal: number;
  individualNetProfit: number;
  individualActiveTranches: number;
  individualFinanciers: number;
  frozenCount: number;
  frozenHeadroom: number;
}) {
  const surplus = coverage >= 0;
  const utilColor = utilizationPct >= 90 ? 'bg-red-500' : utilizationPct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div className="space-y-3">
    <div className="th-kpi-grid grid gap-4 md:grid-cols-3">
      <div className="th-kpi rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Available Credit Facilities</p>
          <Landmark className="h-5 w-5 text-emerald-600" />
        </div>
        <p className="mt-2 break-words text-xl font-bold sm:text-2xl text-slate-800">{fmtMoney(availableCredit, 'SAR')}</p>
        <p className="mt-1 text-xs text-slate-500">Across all lenders (SAR equivalent)</p>
        {frozenCount > 0 && (
          <p
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-sky-700"
            title={`Unused limit of frozen facilities excluded from liquidity: ${fmtMoney(frozenHeadroom, 'SAR')}`}
          >
            <Snowflake className="h-3.5 w-3.5" /> Excludes {frozenCount} frozen facilit{frozenCount === 1 ? 'y' : 'ies'} ({fmtMoney(frozenHeadroom, 'SAR')})
          </p>
        )}
      </div>

      <div className="th-kpi rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payables Due ≤ 30 Days</p>
          <CalendarClock className="h-5 w-5 text-amber-500" />
        </div>
        <p className="mt-2 break-words text-xl font-bold sm:text-2xl text-slate-800">{fmtMoney(upcoming, 'SAR')}</p>
        <p className="mt-1 text-xs text-slate-500">
          {dueCount} item{dueCount === 1 ? '' : 's'} outstanding
          {overdueCount > 0 && <span className="font-semibold text-red-600"> · {overdueCount} overdue</span>}
        </p>
      </div>

      <div
        className={`th-kpi rounded-2xl border p-5 shadow-sm ${
          surplus ? 'th-kpi-hero border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'
        }`}
      >
        <div className="flex items-center justify-between">
          <p className={`text-xs font-semibold uppercase tracking-wide ${surplus ? 'text-emerald-700' : 'text-red-700'}`}>
            30-Day Liquidity Coverage
          </p>
          {surplus ? <TrendingUp className="h-5 w-5 text-emerald-600" /> : <TrendingDown className="h-5 w-5 text-red-600" />}
        </div>
        <p className={`mt-2 break-words text-xl font-bold sm:text-2xl ${surplus ? 'text-emerald-700' : 'text-red-700'}`}>
          {surplus ? '+' : '−'}
          {fmtMoney(Math.abs(coverage), 'SAR')}
        </p>
        <p className={`mt-1 text-xs font-semibold ${surplus ? 'text-emerald-700' : 'text-red-700'}`}>
          {surplus ? 'Surplus — obligations covered' : 'Shortfall — obligations exceed available credit'}
        </p>
      </div>
    </div>

    {/* Secondary executive KPIs */}
    <div className="th-kpi-sm grid grid-cols-1 gap-3 sm:grid-cols-3 xl:grid-cols-5">
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Facility Utilization</p>
          <Gauge className="h-4 w-4 text-slate-400" />
        </div>
        <p className="mt-1 text-lg font-bold text-slate-800">{utilizationPct.toFixed(1)}%</p>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div className={`h-full rounded-full ${utilColor}`} style={{ width: `${Math.min(100, utilizationPct)}%` }} />
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          {fmtMoney(totalUtilized, 'SAR')} of {fmtMoney(totalLimit, 'SAR')}
        </p>
      </div>
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">Weighted Avg Financing Rate</p>
          <Percent className="h-4 w-4 text-indigo-400" />
        </div>
        <p className="mt-1 text-lg font-bold text-indigo-800">{weightedRate === null ? '—' : `${weightedRate.toFixed(2)}%`}</p>
        <p className="mt-1 text-[11px] text-indigo-600/80">
          {weightedCount > 0 ? `Across ${weightedCount} active drawdown${weightedCount === 1 ? '' : 's'} (by outstanding principal)` : 'No active drawdowns'}
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total Available Credit</p>
          <Wallet className="h-4 w-4 text-slate-400" />
        </div>
        <p className="mt-1 text-lg font-bold text-emerald-700">{fmtMoney(availableCredit, 'SAR')}</p>
        <p className="mt-1 text-[11px] text-slate-500">
          {(totalLimit > 0 ? Math.min(100, (availableCredit / totalLimit) * 100) : 0).toFixed(1)}% usable headroom on total limits
          {frozenCount > 0 ? ` · ${frozenCount} frozen excluded` : ''}
        </p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Active Individual Principal</p>
          <Users className="h-4 w-4 text-slate-400" />
        </div>
        <p className="mt-1 text-lg font-bold text-slate-800">{fmtMoney(individualPrincipal, 'SAR')}</p>
        <p className="mt-1 text-[11px] text-slate-500">
          {individualActiveTranches} active tranche{individualActiveTranches === 1 ? '' : 's'} · {individualFinanciers} financier{individualFinanciers === 1 ? '' : 's'}
        </p>
      </div>
      <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">Net Accrued Profit (Individuals)</p>
          <CircleDollarSign className="h-4 w-4 text-amber-500" />
        </div>
        <p className="mt-1 text-lg font-bold text-amber-800">{fmtMoney(individualNetProfit, 'SAR')}</p>
        <p className="mt-1 text-[11px] text-amber-700/80">Accrued to today, less profit repaid (Actual/365)</p>
      </div>
    </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bank logos & monograms                                              */
/* ------------------------------------------------------------------ */

/**
 * Normalises a stored/typed logo link into a loadable URL, or null when unusable.
 * Tolerates what is commonly pasted into Supabase: surrounding spaces/quotes, missing scheme
 * ("www.bank.com/logo.png"), protocol-relative "//cdn…", spaces inside the path, and Supabase
 * Storage paths ("/storage/v1/object/public/…"). Only http(s), data:image and blob: URLs are allowed.
 */
function safeLogoUrl(u: string | null | undefined): string | null {
  let t = (u ?? '').trim().replace(/^["'<\s]+|["'>\s]+$/g, '');
  if (!t) return null;
  if (/^data:image\/[a-z0-9.+-]+[;,]/i.test(t) || /^blob:/i.test(t)) return t;
  if (t.startsWith('//')) t = `https:${t}`;
  else if (/^\/?storage\/v1\//i.test(t) && SUPABASE_URL) t = `${SUPABASE_URL.replace(/\/+$/, '')}/${t.replace(/^\/+/, '')}`;
  else if (!/^[a-z][a-z0-9+.-]*:/i.test(t) && /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/|$)/i.test(t)) t = `https://${t}`;
  if (!/^https?:\/\//i.test(t)) return null;
  try {
    return new URL(t.replace(/\s/g, '%20')).href;
  } catch {
    return null;
  }
}

const MONOGRAM_SKIP = new Set(['al', 'el', 'the', 'bank', 'of', 'and', '&', 'co', 'company', 'ltd', 'plc', 'bsc', 'sa', 'ag', 'banque', 'بنك', 'مصرف']);

/** 1–2 letter monogram: initials of the first two meaningful words ("Saudi National Bank" → SN, "SNB" → SN, "Al Rajhi Bank" → RJ). */
function bankMonogram(name: string): string {
  const words = name
    .trim()
    .split(/[\s\-_.,/()]+/)
    .filter(Boolean);
  const meaningful = words.filter((w) => !MONOGRAM_SKIP.has(w.toLowerCase()));
  const pool = meaningful.length ? meaningful : words;
  if (pool.length === 0) return '?';
  if (pool.length >= 2) return (Array.from(pool[0])[0] + Array.from(pool[1])[0]).toUpperCase();
  const chars = Array.from(pool[0]);
  if (chars.length === 1) return chars[0].toUpperCase();
  // Single word: first letter + next consonant (Latin), else the second character.
  const next = chars.slice(1).find((c) => /[bcdfghjklmnpqrstvwxyz]/i.test(c)) ?? chars[1];
  return (chars[0] + next).toUpperCase();
}

/** Deterministic, print-safe monogram colours (bg / text), picked by a hash of the bank name. */
const MONOGRAM_COLORS: [string, string][] = [
  ['#d1fae5', '#047857'],
  ['#e0f2fe', '#0369a1'],
  ['#ede9fe', '#6d28d9'],
  ['#fef3c7', '#b45309'],
  ['#ffe4e6', '#be123c'],
  ['#ccfbf1', '#0f766e'],
  ['#e0e7ff', '#4338ca'],
  ['#fae8ff', '#a21caf'],
];
function monogramColor(name: string): [string, string] {
  let h = 0;
  for (const ch of name.trim().toLowerCase()) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return MONOGRAM_COLORS[h % MONOGRAM_COLORS.length];
}

/**
 * Bank identity chip used everywhere a lender is shown: logo thumbnail (if the URL loads)
 * or a coloured circular monogram, followed by the bold bank name.
 */
function BankBadge({
  name,
  logoUrl,
  size = 'sm',
  showName = true,
  className = '',
  nameClassName = 'font-semibold text-slate-800',
}: {
  name: string;
  logoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
  className?: string;
  nameClassName?: string;
}) {
  const url = safeLogoUrl(logoUrl);
  // Load attempts per URL: 0 = no-referrer, 1 = retry with the browser's default referrer
  // (some CDNs reject referrer-less requests), 2 = give up → monogram. Keyed by URL so an
  // edited link starts fresh without an effect.
  const [attempt, setAttempt] = useState<{ url: string | null; n: number }>({ url: null, n: 0 });
  const tries = attempt.url === url ? attempt.n : 0;
  const showLogo = url !== null && tries < 2;
  const box = size === 'lg' ? 'h-10 w-10 text-sm' : size === 'md' ? 'h-7 w-7 text-[11px]' : 'h-6 w-6 text-[10px]';
  const display = name.trim() || '—';
  const [bg, fg] = monogramColor(display);
  return (
    <span className={`inline-flex min-w-0 items-center gap-2 ${className}`}>
      {showLogo ? (
        <img
          key={`${url}#${tries}`}
          src={url}
          alt={`${display} logo`}
          className={`${box} shrink-0 rounded-md border border-slate-200 bg-white object-contain p-0.5`}
          decoding="async"
          referrerPolicy={tries === 0 ? 'no-referrer' : undefined}
          onError={() => setAttempt({ url, n: tries + 1 })}
        />
      ) : (
        <span
          aria-hidden={showName}
          title={url ? `Logo could not be loaded: ${url}` : showName ? undefined : display}
          className={`${box} inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold leading-none ring-1 ring-black/5`}
          style={{ backgroundColor: bg, color: fg }}
        >
          {bankMonogram(display)}
        </span>
      )}
      {showName && <span className={`min-w-0 break-words ${nameClassName}`}>{display}</span>}
    </span>
  );
}

/** Optional "Bank Logo URL" input with a live preview (falls back to the monogram on broken links). */
function LogoUrlField({ value, onChange, bankName }: { value: string; onChange: (v: string) => void; bankName: string }) {
  const trimmed = value.trim();
  const invalid = trimmed !== '' && safeLogoUrl(trimmed) === null;
  return (
    <div>
      <label className={labelCls}>
        Bank Logo URL <span className="font-normal normal-case text-slate-400">(optional)</span>
      </label>
      <div className="flex items-center gap-3">
        <input
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          className={`${inputCls} ${invalid ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://.../bank-logo.png"
        />
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50" title="Logo preview">
          <BankBadge name={bankName || 'Bank'} logoUrl={trimmed} size="lg" showName={false} />
        </div>
      </div>
      <p className={`mt-1 text-xs ${invalid ? 'text-red-600' : 'text-slate-400'}`}>
        {invalid
          ? 'Not a usable image link — use e.g. https://example.com/logo.png'
          : 'Public PNG/SVG/JPG link. If it fails to load, a monogram of the bank name is shown instead.'}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Export (CSV / PDF) & column-filter helpers — pure browser APIs      */
/* ------------------------------------------------------------------ */

type Cell = string | number;

const fileSlug = (s: string): string =>
  s
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '_') || 'Company';

const csvEscape = (v: Cell): string => {
  const t = typeof v === 'number' ? String(round2(v)) : v;
  return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

/** Downloads rows as a UTF-8 (BOM) CSV that opens cleanly in Excel, including Arabic text. */
function exportCSV(filename: string, headers: string[], rows: Cell[][]): void {
  const lines = [headers, ...rows].map((r) => r.map(csvEscape).join(','));
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const htmlEscape = (v: Cell): string =>
  String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Opens a landscape, print-formatted report window and triggers window.print() (Save as PDF). Returns false if blocked. */
function exportPDF(opts: {
  title: string;
  company: string;
  filters: string[];
  headers: string[];
  rows: Cell[][];
  numericCols: number[];
  totals: [string, string][];
  /**
   * Optional bank column: renders a logo (or monogram fallback) before the name in column `col`; `logos[i]` belongs to `rows[i]`.
   * `plain[i] === true` keeps that row's cell as plain text (e.g. operational payees in a mixed list).
   */
  bank?: { col: number; logos: (string | null)[]; plain?: boolean[] };
  /** Optional executive summary sections printed above the table. */
  summary?: { title: string; cards: { label: string; value: string; sub?: string; tone?: 'good' | 'bad' | 'neutral' }[] }[];
}): boolean {
  const w = window.open('', '_blank');
  if (!w) return false;
  const num = new Set(opts.numericCols);
  const fmtCell = (v: Cell) => (typeof v === 'number' ? moneyFmt.format(v) : v);
  // Bank cell: <img> needs no CORS to display; if it fails, onerror hides it and reveals the monogram.
  const bankCell = (name: string, logo: string | null): string => {
    const display = name.trim() || '—';
    const [bg, fg] = monogramColor(display);
    const mono = `<span class="mono" style="background:${bg};color:${fg};${logo ? 'display:none' : ''}">${htmlEscape(bankMonogram(display))}</span>`;
    const img = logo
      ? `<img class="logo" src="${htmlEscape(logo)}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';" />`
      : '';
    return `<span class="bank">${img}${mono}<b>${htmlEscape(name)}</b></span>`;
  };
  const renderCell = (c: Cell, i: number, ri: number): string =>
    opts.bank && i === opts.bank.col && typeof c === 'string' && c !== '' && !opts.bank.plain?.[ri]
      ? bankCell(c, safeLogoUrl(opts.bank.logos[ri]))
      : htmlEscape(fmtCell(c));
  const thead = opts.headers.map((h, i) => `<th class="${num.has(i) ? 'n' : ''}">${htmlEscape(h)}</th>`).join('');
  const tbody =
    opts.rows.length === 0
      ? `<tr><td colspan="${opts.headers.length}" class="empty">No rows match the current filters.</td></tr>`
      : opts.rows
          .map((r, ri) => `<tr>${r.map((c, i) => `<td class="${num.has(i) ? 'n' : ''}">${renderCell(c, i, ri)}</td>`).join('')}</tr>`)
          .join('');
  const totals = opts.totals.map(([k, v]) => `<div class="tot"><span>${htmlEscape(k)}</span><strong>${htmlEscape(v)}</strong></div>`).join('');
  const exported = new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  w.document.open();
  w.document.write(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" />
<title>${htmlEscape(opts.company)} — ${htmlEscape(opts.title)}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Tahoma, Arial, sans-serif; color: #0f172a; margin: 0; padding: 16px; font-size: 11px; }
  .brand { display: flex; align-items: center; gap: 10px; }
  .brand img { height: 42px; width: auto; }
  footer .flogo { height: 12px; width: auto; vertical-align: -2px; margin-right: 5px; }
  header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #059669; padding-bottom: 8px; margin-bottom: 10px; }
  h1 { font-size: 18px; margin: 0; }
  h2 { font-size: 13px; margin: 2px 0 0; color: #475569; font-weight: 600; }
  .meta { text-align: right; color: #475569; }
  .filters { background: #f1f5f9; border-radius: 6px; padding: 6px 10px; margin-bottom: 10px; color: #334155; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #0f172a; color: #fff; text-align: left; padding: 6px; font-size: 10px; text-transform: uppercase; letter-spacing: .03em; }
  td { padding: 5px 6px; border-bottom: 1px solid #e2e8f0; vertical-align: top; unicode-bidi: plaintext; }
  tr:nth-child(even) td { background: #f8fafc; }
  .n { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .empty { text-align: center; color: #94a3b8; padding: 20px; }
  .bank { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
  .bank b { font-weight: 700; white-space: normal; }
  .bank .logo { width: 22px; height: 22px; object-fit: contain; border: 1px solid #e2e8f0; border-radius: 4px; background: #fff; padding: 1px; flex-shrink: 0; }
  .bank .mono { width: 22px; height: 22px; border-radius: 9999px; display: inline-flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 800; flex-shrink: 0; }
  .totals { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
  .tot { border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; min-width: 180px; display: flex; justify-content: space-between; gap: 12px; }
  .exec { margin-bottom: 10px; }
  .exec h3 { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #475569; margin: 0 0 6px; }
  .cards { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
  .exec + .exec .cards { grid-template-columns: repeat(4, 1fr); }
  .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; display: flex; flex-direction: column; gap: 2px; page-break-inside: avoid; }
  .card span { font-size: 9px; text-transform: uppercase; color: #64748b; letter-spacing: .03em; }
  .card strong { font-size: 13px; }
  .card em { font-style: normal; font-size: 9px; color: #64748b; }
  .card.good { border-color: #6ee7b7; background: #ecfdf5; } .card.good strong { color: #047857; }
  .card.bad { border-color: #fca5a5; background: #fef2f2; } .card.bad strong { color: #b91c1c; }
  footer { margin-top: 18px; border-top: 1px solid #e2e8f0; padding-top: 6px; display: flex; justify-content: space-between; color: #64748b; font-size: 10px; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  @media print { .card { -webkit-print-color-adjust: exact; print-color-adjust: exact; } body { padding: 0; } th { -webkit-print-color-adjust: exact; print-color-adjust: exact; } tr:nth-child(even) td, .filters, .bank .mono { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style></head><body>
<header><div class="brand"><img src="${SALABA_LOGO}" alt="Salaba Energy" /><div><h1>${htmlEscape(opts.company)}</h1><h2>${htmlEscape(opts.title)}</h2></div></div>
<div class="meta">Salaba Treasury &amp; Payments Tracker<br/>Exported: ${htmlEscape(exported)}<br/>Rows: ${opts.rows.length}</div></header>
${(opts.summary ?? [])
  .map(
    (sec) =>
      `<section class="exec"><h3>${htmlEscape(sec.title)}</h3><div class="cards">${sec.cards
        .map(
          (c) =>
            `<div class="card ${c.tone ?? 'neutral'}"><span>${htmlEscape(c.label)}</span><strong>${htmlEscape(c.value)}</strong>${
              c.sub ? `<em>${htmlEscape(c.sub)}</em>` : ''
            }</div>`,
        )
        .join('')}</div></section>`,
  )
  .join('')}
<div class="filters"><strong>Active filters:</strong> ${opts.filters.length ? opts.filters.map(htmlEscape).join(' · ') : 'None (all rows)'}</div>
<table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>
<div class="totals">${totals}</div>
<footer><span><img class="flogo" src="${SALABA_LOGO}" alt="" />Salaba Treasury &amp; Payments Tracker</span><span>Developed by Ahmed Khalifa</span></footer>
<script>window.addEventListener('load', function () { setTimeout(function () { window.focus(); window.print(); }, 300); });</script>
</body></html>`);
  w.document.close();
  return true;
}

/** Sums amounts per currency → "1,000.00 SAR · 200.00 USD". */
const sumByCurrency = (items: { amount: number; currency: string }[]): string => {
  const m = new Map<string, number>();
  for (const it of items) m.set(it.currency, (m.get(it.currency) ?? 0) + it.amount);
  if (m.size === 0) return '0.00';
  return [...m.entries()].map(([c, v]) => fmtMoney(v, c)).join(' · ');
};

const countdownText = (dueDate: string, status: PayableStatus): string => {
  if (status === 'Paid') return 'Settled';
  const d = daysBetween(todayISO(), dueDate);
  if (d < 0) return `Overdue ${Math.abs(d)}d`;
  if (d === 0) return 'Due Today';
  return `${d}d left`;
};

/* Collapsible sections — show/hide state remembered per browser (UI-only) */
const SECTION_KEY_PREFIX = 'salaba.section.';

function useSectionOpen(key: string, defaultOpen = true): [boolean, () => void] {
  const [open, setOpen] = useState<boolean>(() => {
    try {
      const v = window.localStorage.getItem(SECTION_KEY_PREFIX + key);
      return v === null ? defaultOpen : v === '1';
    } catch {
      return defaultOpen;
    }
  });
  const toggle = useCallback(() => {
    setOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SECTION_KEY_PREFIX + key, next ? '1' : '0');
      } catch {
        /* storage unavailable — keep in-memory state */
      }
      return next;
    });
  }, [key]);
  return [open, toggle];
}

function SectionToggle({ open, onToggle, label }: { open: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      title={open ? `Hide ${label}` : `Show ${label}`}
      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-800"
    >
      {open ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      {open ? 'Hide' : 'Show'}
      <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
    </button>
  );
}

/* Payments table view mode (Executive / Detailed) — UI preference only, persisted per browser */
type PaymentsViewMode = 'executive' | 'detailed';
const PAYMENTS_VIEW_KEY = 'salaba.payments.viewMode';

function readPaymentsViewMode(): PaymentsViewMode {
  try {
    return window.localStorage.getItem(PAYMENTS_VIEW_KEY) === 'detailed' ? 'detailed' : 'executive';
  } catch {
    return 'executive';
  }
}

function usePaymentsViewMode(): [PaymentsViewMode, (m: PaymentsViewMode) => void] {
  const [mode, setMode] = useState<PaymentsViewMode>(readPaymentsViewMode);
  const update = useCallback((m: PaymentsViewMode) => {
    setMode(m);
    try {
      window.localStorage.setItem(PAYMENTS_VIEW_KEY, m);
    } catch {
      /* storage unavailable (private mode) — keep in-memory choice */
    }
  }, []);
  return [mode, update];
}

function ViewModeToggle({ mode, onChange }: { mode: PaymentsViewMode; onChange: (m: PaymentsViewMode) => void }) {
  const opts: { key: PaymentsViewMode; label: string; icon: ReactNode; hint: string }[] = [
    { key: 'executive', label: 'Executive View', icon: <LayoutDashboard className="h-3.5 w-3.5" />, hint: 'Compact management view (5 columns, expandable rows)' },
    { key: 'detailed', label: 'Detailed View', icon: <Table2 className="h-3.5 w-3.5" />, hint: 'Full accounting view (all columns)' },
  ];
  return (
    <div role="group" aria-label="Table view mode" className="th-seg hidden items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 md:inline-flex">
      {opts.map((o) => {
        const active = mode === o.key;
        return (
          <button
            key={o.key}
            type="button"
            aria-pressed={active}
            data-active={active}
            title={o.hint}
            onClick={() => onChange(o.key)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              active ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {o.icon} {o.label}
          </button>
        );
      })}
    </div>
  );
}

function ExportButtons({ onExcel, onPdf, count }: { onExcel: () => void; onPdf: () => void; count: number }) {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={onExcel}
        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 sm:flex-none sm:py-1.5"
        title={`Export ${count} filtered row(s) to Excel (CSV)`}
      >
        <FileSpreadsheet className="h-4 w-4" /> Export Excel
      </button>
      <button
        type="button"
        onClick={onPdf}
        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 sm:flex-none sm:py-1.5"
        title={`Export ${count} filtered row(s) to PDF`}
      >
        <FileText className="h-4 w-4" /> Export PDF
      </button>
    </div>
  );
}

function ClearFiltersButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
    >
      <FilterX className="h-4 w-4" /> Clear All Filters
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Excel / Airtable-style column header filters                        */
/* ------------------------------------------------------------------ */

type FilterKind = 'set' | 'date' | 'range';

interface ColumnDef<T> {
  key: string;
  label: string;
  kind: FilterKind;
  /** set → display value, date → ISO yyyy-mm-dd, range → number */
  get: (row: T) => string | number;
}

type FilterValue =
  | { kind: 'set'; values: string[] }
  | { kind: 'date'; from: string; to: string; preset: string }
  | { kind: 'range'; min: string; max: string };

type FilterState = Record<string, FilterValue | undefined>;

const isFilterActive = (v: FilterValue | undefined): v is FilterValue => {
  if (!v) return false;
  if (v.kind === 'set') return v.values.length > 0;
  if (v.kind === 'date') return Boolean(v.from || v.to);
  return v.min !== '' || v.max !== '';
};

function applyColumnFilters<T>(rows: T[], cols: ColumnDef<T>[], state: FilterState): T[] {
  const active = cols.filter((c) => isFilterActive(state[c.key]));
  if (active.length === 0) return rows;
  return rows.filter((r) =>
    active.every((c) => {
      const v = state[c.key] as FilterValue;
      const x = c.get(r);
      if (v.kind === 'set') return v.values.includes(String(x));
      if (v.kind === 'date') {
        const d = String(x);
        if (!d) return false;
        if (v.from && d < v.from) return false;
        if (v.to && d > v.to) return false;
        return true;
      }
      const n = Number(x);
      if (v.min !== '' && n < num(v.min)) return false;
      if (v.max !== '' && n > num(v.max)) return false;
      return true;
    }),
  );
}

function filterChipText<T>(c: ColumnDef<T>, v: FilterValue): string {
  if (v.kind === 'set') {
    const shown = v.values.length <= 2 ? v.values.join(', ') : `${v.values.slice(0, 2).join(', ')} +${v.values.length - 2}`;
    return `${c.label}: ${shown}`;
  }
  if (v.kind === 'date') {
    if (v.preset) return `${c.label}: ${v.preset}`;
    if (v.from && v.to) return `${c.label}: ${fmtDate(v.from)} → ${fmtDate(v.to)}`;
    return v.from ? `${c.label}: from ${fmtDate(v.from)}` : `${c.label}: until ${fmtDate(v.to)}`;
  }
  const f = (s: string) => moneyFmt.format(num(s));
  if (v.min !== '' && v.max !== '') return `${c.label}: ${f(v.min)} – ${f(v.max)}`;
  return v.min !== '' ? `${c.label}: ≥ ${f(v.min)}` : `${c.label}: ≤ ${f(v.max)}`;
}

/** Column filter state for one table. */
function useColumnFilters() {
  const [state, setState] = useState<FilterState>({});
  const setCol = useCallback((key: string, v: FilterValue | undefined) => setState((prev) => ({ ...prev, [key]: v })), []);
  const clearAll = useCallback(() => setState({}), []);
  return { state, setCol, clearAll, setState };
}

const popInputCls =
  'w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-base text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 sm:py-1.5 sm:text-sm';

/**
 * Filter icon (or pill on mobile) that opens a floating popover anchored to it.
 * Rendered through a portal with fixed positioning so scroll containers never clip it.
 */
function ColumnFilterButton<T>({
  col,
  rows,
  value,
  onChange,
  variant = 'icon',
}: {
  col: ColumnDef<T>;
  rows: T[];
  value: FilterValue | undefined;
  onChange: (v: FilterValue | undefined) => void;
  variant?: 'icon' | 'pill';
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; maxH: number }>({ left: 0, top: 0, maxH: 360 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const active = isFilterActive(value);

  const place = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.min(288, window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    if (below >= 280 || below >= above) setPos({ left, top: r.bottom + 6, maxH: Math.max(160, below) });
    else setPos({ left, bottom: window.innerHeight - r.top + 6, maxH: Math.max(160, above) });
  }, []);

  useEffect(() => {
    if (!open) return;
    place();
    const onDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);

  const trigger =
    variant === 'icon' ? (
      <button
        ref={btnRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded transition ${
          active ? 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200' : 'text-slate-400 hover:bg-slate-200 hover:text-slate-600'
        }`}
        title={`Filter ${col.label}`}
        aria-label={`Filter ${col.label}`}
        aria-expanded={open}
      >
        <Filter className="h-3.5 w-3.5" />
      </button>
    ) : (
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition ${
          active ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-600'
        }`}
        aria-expanded={open}
      >
        <Filter className="h-3.5 w-3.5" />
        {col.label}
        <ChevronDown className="h-3 w-3" />
      </button>
    );

  return (
    <>
      {trigger}
      {open &&
        createPortal(
          <div
            ref={popRef}
            style={{ left: pos.left, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
            className="fixed z-[70] flex w-[min(18rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left text-sm font-normal normal-case tracking-normal text-slate-700 shadow-2xl"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <Filter className="h-3.5 w-3.5" /> {col.label}
              </span>
              <button type="button" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={() => setOpen(false)} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {col.kind === 'set' && <SetFilterBody col={col} rows={rows} value={value} onChange={onChange} />}
              {col.kind === 'date' && <DateFilterBody value={value} onChange={onChange} />}
              {col.kind === 'range' && <RangeFilterBody value={value} onChange={onChange} />}
            </div>
            {active && (
              <div className="border-t border-slate-100 px-3 py-2 text-right">
                <button type="button" className="text-xs font-semibold text-red-600 hover:underline" onClick={() => onChange(undefined)}>
                  Remove filter
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

function SetFilterBody<T>({
  col,
  rows,
  value,
  onChange,
}: {
  col: ColumnDef<T>;
  rows: T[];
  value: FilterValue | undefined;
  onChange: (v: FilterValue | undefined) => void;
}) {
  const [q, setQ] = useState('');
  const selected = value && value.kind === 'set' ? value.values : [];
  const options = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of rows) {
      const v = String(col.get(r));
      counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    // Keep selected values listed even if no row currently has them.
    for (const s of selected) if (!counts.has(s)) counts.set(s, 0);
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [rows, col, selected]);
  const shown = q.trim() ? options.filter(([v]) => v.toLowerCase().includes(q.trim().toLowerCase())) : options;
  const commit = (vals: string[]) => onChange(vals.length ? { kind: 'set', values: vals } : undefined);
  const toggle = (v: string) => commit(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input className={`${popInputCls} pl-8`} placeholder="Search values…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      </div>
      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          className="font-semibold text-indigo-600 hover:underline"
          onClick={() => commit([...new Set([...selected, ...shown.map(([v]) => v)])])}
        >
          Select All{q.trim() ? ' (matching)' : ''}
        </button>
        <button type="button" className="font-semibold text-slate-500 hover:underline" onClick={() => commit([])}>
          Clear
        </button>
      </div>
      <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-100">
        {shown.length === 0 ? (
          <p className="px-3 py-4 text-center text-xs text-slate-400">No values</p>
        ) : (
          shown.map(([v, count]) => (
            <label key={v} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50 sm:py-1.5">
              <input type="checkbox" className="h-4 w-4 shrink-0 accent-indigo-600" checked={selected.includes(v)} onChange={() => toggle(v)} />
              <span className="min-w-0 flex-1 truncate" title={v}>
                {v || '(blank)'}
              </span>
              <span className="text-xs text-slate-400">{count}</span>
            </label>
          ))
        )}
      </div>
      <p className="text-[11px] text-slate-400">{selected.length ? `${selected.length} selected` : 'No selection — all rows shown'}</p>
    </div>
  );
}

function DateFilterBody({ value, onChange }: { value: FilterValue | undefined; onChange: (v: FilterValue | undefined) => void }) {
  const cur = value && value.kind === 'date' ? value : { kind: 'date' as const, from: '', to: '', preset: '' };
  const set = (from: string, to: string, preset = '') => onChange(from || to ? { kind: 'date', from, to, preset } : undefined);
  const today = todayISO();
  const presets: [string, string, string][] = [
    ['Today', today, today],
    ['Next 7 Days', today, addDays(today, 7)],
    ['Next 30 Days', today, addDays(today, 30)],
    ['Overdue', '', addDays(today, -1)],
  ];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {presets.map(([label, f, t]) => (
          <button
            key={label}
            type="button"
            onClick={() => set(f, t, label)}
            className={`rounded-lg border px-2 py-2 text-xs font-semibold transition sm:py-1.5 ${
              cur.preset === label ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">From Date</p>
        <input type="date" className={popInputCls} value={cur.from} onChange={(e) => set(e.target.value, cur.to)} />
      </div>
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">To Date</p>
        <input type="date" className={popInputCls} value={cur.to} onChange={(e) => set(cur.from, e.target.value)} />
      </div>
    </div>
  );
}

function RangeFilterBody({ value, onChange }: { value: FilterValue | undefined; onChange: (v: FilterValue | undefined) => void }) {
  const cur = value && value.kind === 'range' ? value : { kind: 'range' as const, min: '', max: '' };
  const set = (min: string, max: string) => onChange(min !== '' || max !== '' ? { kind: 'range', min, max } : undefined);
  return (
    <div className="grid grid-cols-2 gap-2">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Min</p>
        <input type="number" step="any" inputMode="decimal" className={popInputCls} value={cur.min} onChange={(e) => set(e.target.value, cur.max)} placeholder="No min" autoFocus />
      </div>
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Max</p>
        <input type="number" step="any" inputMode="decimal" className={popInputCls} value={cur.max} onChange={(e) => set(cur.min, e.target.value)} placeholder="No max" />
      </div>
    </div>
  );
}

/** Compact single-line header cell: label + optional filter icon. */
function FilterTh<T>({
  label,
  col,
  rows,
  filters,
  align = 'left',
}: {
  label: string;
  col?: ColumnDef<T>;
  rows: T[];
  filters: ReturnType<typeof useColumnFilters>;
  align?: 'left' | 'right';
}) {
  return (
    <th className={`whitespace-nowrap px-4 py-3 ${align === 'right' ? 'text-right' : ''}`}>
      <div className={`inline-flex items-center gap-1 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        <span>{label}</span>
        {col && <ColumnFilterButton col={col} rows={rows} value={filters.state[col.key]} onChange={(v) => filters.setCol(col.key, v)} />}
      </div>
    </th>
  );
}

/** Slim bar of dismissible active-filter chips + Clear All (renders nothing when no filter is active). */
/* ------------------------------------------------------------------ */
/* Table quick search (UI-only; filters rows already loaded)           */
/* ------------------------------------------------------------------ */
type SearchExtra = string | number | null | undefined;
const SEARCH_SKIP_KEYS = new Set([
  'id', 'company_id', 'created_by', 'logo_url', 'payee_id', 'category_id', 'facility_id', 'financier_id', 'tranche_id', 'drawdown_id',
]);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}/;

function pushSearchTokens(v: unknown, out: string[], depth: number) {
  if (v === null || v === undefined) return;
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return;
    out.push(String(v), v.toFixed(2), v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    return;
  }
  if (typeof v === 'string') {
    out.push(v);
    if (ISO_DATE_RE.test(v)) out.push(fmtDate(v.slice(0, 10)));
    return;
  }
  if (typeof v === 'boolean') return;
  if (typeof v === 'object' && depth < 2) {
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (!SEARCH_SKIP_KEYS.has(k)) pushSearchTokens(val, out, depth + 1);
    }
  }
}

/** Lower-cased text of every visible field of a row (+ resolved names), used by the table search bars. */
function rowSearchText(row: object, extras: SearchExtra[] = []): string {
  const out: string[] = [];
  pushSearchTokens(row, out, 0);
  for (const e of extras) pushSearchTokens(e, out, 2);
  return out.join(' \u0001 ').toLowerCase();
}

/** Every word of the query must appear somewhere in the row (amount commas are optional). */
function matchesSearch(hay: string, query: string): boolean {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((w) => hay.includes(w) || (w.includes(',') && hay.includes(w.replace(/,/g, ''))));
}

function filterBySearch<T extends object>(rows: T[], query: string, extras?: (r: T) => SearchExtra[]): T[] {
  if (!query.trim()) return rows;
  return rows.filter((r) => matchesSearch(rowSearchText(r, extras ? extras(r) : []), query));
}

function searchChipFor(query: string, clear: () => void) {
  const q = query.trim();
  return q ? [{ key: '__search', label: `Search: "${q}"`, onRemove: clear }] : [];
}

function TableSearchBar({
  value,
  onChange,
  placeholder = 'Search by reference, name, amount, date, notes…',
  shown,
  total,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  shown: number;
  total: number;
}) {
  const active = value.trim().length > 0;
  return (
    <div className="flex flex-col gap-2 border-b border-slate-200 bg-slate-50/60 px-4 py-2.5 sm:flex-row sm:items-center sm:px-5">
      <div className="relative w-full sm:max-w-md">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          className={`${inputCls} bg-white pl-8 pr-8`}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onChange('');
          }}
          aria-label="Search table"
        />
        {active && (
          <button
            type="button"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            onClick={() => onChange('')}
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {active && (
        <span className={`text-xs font-medium ${shown === 0 ? 'text-rose-600' : 'text-slate-500'}`}>
          {shown === 0 ? 'No matching rows' : `${shown} of ${total} row(s) match`}
        </span>
      )}
    </div>
  );
}

function FilterChipsBar<T>({
  cols,
  filters,
  extras = [],
  onClearAll,
}: {
  cols: ColumnDef<T>[];
  filters: ReturnType<typeof useColumnFilters>;
  extras?: { key: string; label: string; onRemove: () => void }[];
  onClearAll?: () => void;
}) {
  const chips = [
    ...cols
      .filter((c) => isFilterActive(filters.state[c.key]))
      .map((c) => ({ key: c.key, label: filterChipText(c, filters.state[c.key] as FilterValue), onRemove: () => filters.setCol(c.key, undefined) })),
    ...extras,
  ];
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-indigo-100 bg-indigo-50/50 px-4 py-2 sm:px-5">
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex max-w-full items-center gap-1 rounded-full border border-indigo-200 bg-white py-1 pl-3 pr-1 text-xs font-medium text-indigo-700"
        >
          <span className="truncate">{chip.label}</span>
          <button
            type="button"
            className="rounded-full p-1 text-indigo-400 hover:bg-indigo-100 hover:text-indigo-700"
            onClick={chip.onRemove}
            aria-label={`Remove filter ${chip.label}`}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <ClearFiltersButton onClick={onClearAll ?? filters.clearAll} />
    </div>
  );
}

/** Mobile (md:hidden) horizontally scrollable row of filter pills — same filters as the table header. */
function MobileFilterBar<T>({ cols, rows, filters }: { cols: ColumnDef<T>[]; rows: T[]; filters: ReturnType<typeof useColumnFilters> }) {
  return (
    <div className="flex gap-2 overflow-x-auto whitespace-nowrap border-b border-slate-200 px-4 py-2.5 [scrollbar-width:none] md:hidden">
      {cols.map((c) => (
        <ColumnFilterButton key={c.key} col={c} rows={rows} value={filters.state[c.key]} onChange={(v) => filters.setCol(c.key, v)} variant="pill" />
      ))}
    </div>
  );
}

/** Text lines describing active filters (for the PDF header). */
function filterSummary<T>(cols: ColumnDef<T>[], state: FilterState): string[] {
  return cols.filter((c) => isFilterActive(state[c.key])).map((c) => filterChipText(c, state[c.key] as FilterValue));
}

/* ------------------------------------------------------------------ */
/* AI Treasury Insights (collapsible)                                  */
/* ------------------------------------------------------------------ */

type InsightSeverity = 'critical' | 'warning' | 'info' | 'success';

interface Insight {
  key: string;
  category: string;
  severity: InsightSeverity;
  title: string;
  detail: string;
  items: string[];
}

const SEVERITY_STYLES: Record<InsightSeverity, { box: string; icon: string; chip: string; dot: string }> = {
  critical: { box: 'border-red-200 bg-red-50', icon: 'text-red-600', chip: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
  warning: { box: 'border-amber-200 bg-amber-50', icon: 'text-amber-600', chip: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  info: { box: 'border-sky-200 bg-sky-50', icon: 'text-sky-600', chip: 'bg-sky-100 text-sky-700', dot: 'bg-sky-500' },
  success: { box: 'border-emerald-200 bg-emerald-50', icon: 'text-emerald-600', chip: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
};

function buildInsights({
  payables,
  facilities,
  drawdowns,
  utilizedByFacility,
  availableCreditSAR,
  payeeName,
}: {
  payables: Payable[];
  facilities: Facility[];
  drawdowns: Drawdown[];
  utilizedByFacility: Map<string, number>;
  availableCreditSAR: number;
  payeeName: Map<string, string>;
}): Insight[] {
  const insights: Insight[] = [];
  const today = todayISO();
  const horizon = addDays(today, 30);
  const sar = (n: number) => fmtMoney(n, 'SAR');
  const open = payables.filter((p) => p.status !== 'Paid' && p.total_amount - p.paid_amount > 0.005);
  const outstandingSAR = (p: Payable) => toSAR(Math.max(0, p.total_amount - p.paid_amount), p.currency);
  const label = (p: Payable) => payeeName.get(p.payee_id ?? '') ?? (p.is_bank_repayment ? 'Bank repayment' : 'Payable');

  /* 1. Overdue alerts */
  const overdue = open.filter((p) => p.due_date < today).sort((a, b) => (a.due_date < b.due_date ? -1 : 1));
  if (overdue.length > 0) {
    const total = overdue.reduce((s, p) => s + outstandingSAR(p), 0);
    insights.push({
      key: 'overdue',
      category: 'Overdue Alert',
      severity: 'critical',
      title: `${overdue.length} overdue item${overdue.length === 1 ? '' : 's'} totalling ${sar(total)}`,
      detail: 'Settle or reschedule these first — they already count against your 30-day liquidity.',
      items: overdue.slice(0, 5).map(
        (p) =>
          `${label(p)} — ${fmtMoney(p.total_amount - p.paid_amount, p.currency)} due ${fmtDate(p.due_date)} (${daysBetween(p.due_date, today)} days overdue)${
            p.is_bank_repayment ? ' · Bank Financing' : ''
          }`,
      ),
    });
  } else {
    insights.push({
      key: 'overdue',
      category: 'Overdue Alert',
      severity: 'success',
      title: 'No overdue obligations',
      detail: 'All payables and bank repayments are current.',
      items: [],
    });
  }

  /* 2. Cash crunch — dates in the next 30 days where cumulative outflows exceed available credit */
  const upcoming = open.filter((p) => p.due_date <= horizon);
  const byDate = new Map<string, number>();
  for (const p of upcoming) {
    const bucket = p.due_date < today ? today : p.due_date;
    byDate.set(bucket, (byDate.get(bucket) ?? 0) + outstandingSAR(p));
  }
  const dates = [...byDate.keys()].sort();
  let cumulative = 0;
  const breaches: { date: string; cumulative: number; gap: number }[] = [];
  for (const d of dates) {
    cumulative += byDate.get(d) ?? 0;
    if (cumulative > availableCreditSAR + 0.005) breaches.push({ date: d, cumulative, gap: cumulative - availableCreditSAR });
  }
  if (breaches.length > 0) {
    const first = breaches[0];
    insights.push({
      key: 'crunch',
      category: 'Cash Crunch',
      severity: 'critical',
      title: `Cash crunch from ${fmtDate(first.date)} — shortfall of ${sar(first.gap)}`,
      detail: `Cumulative outflows exceed available credit (${sar(availableCreditSAR)}) on ${breaches.length} date${
        breaches.length === 1 ? '' : 's'
      } in the next 30 days. Arrange funding or defer payments before the first date.`,
      items: breaches
        .slice(0, 6)
        .map((b) => `${fmtDate(b.date)} — cumulative outflow ${sar(b.cumulative)} · gap ${sar(b.gap)}`),
    });
  } else if (dates.length > 0) {
    insights.push({
      key: 'crunch',
      category: 'Cash Crunch',
      severity: 'success',
      title: 'Available credit covers every outflow in the next 30 days',
      detail: `Peak cumulative outflow ${sar(cumulative)} vs available credit ${sar(availableCreditSAR)} — headroom ${sar(
        availableCreditSAR - cumulative,
      )}.`,
      items: [],
    });
  } else {
    insights.push({
      key: 'crunch',
      category: 'Cash Crunch',
      severity: 'info',
      title: 'No outflows scheduled in the next 30 days',
      detail: 'Nothing is due before ' + fmtDate(horizon) + '.',
      items: [],
    });
  }

  /* 3. Facility optimisation — cheapest facility with the most headroom */
  const rated = facilities
    .map((f) => {
      const available = effectiveAvailable(f, utilizedByFacility.get(f.id) ?? 0);
      const ds = drawdowns.filter((d) => d.facility_id === f.id);
      let weight = 0;
      let weighted = 0;
      for (const d of ds) {
        const days = d.duration_days ?? daysBetween(d.grant_date, d.repayment_date);
        const r = d.profit_rate ?? impliedRate(d.principal_amount, d.repayment_amount, days);
        if (r !== null) {
          weighted += r * d.principal_amount;
          weight += d.principal_amount;
        }
      }
      const avgRate = weight > 0 ? weighted / weight : null;
      return { f, available, availableSAR: toSAR(available, f.currency), avgRate, cost: f.admin_fee_rate + (avgRate ?? 0) };
    })
    .filter((x) => x.available > 0.005);
  if (facilities.length === 0) {
    insights.push({
      key: 'facility',
      category: 'Facility Optimization',
      severity: 'info',
      title: 'No credit facilities recorded',
      detail: 'Add your bank facilities to get funding recommendations.',
      items: [],
    });
  } else if (rated.length === 0) {
    insights.push({
      key: 'facility',
      category: 'Facility Optimization',
      severity: 'warning',
      title: 'All facilities are fully utilized',
      detail: 'No facility has available headroom. Repay drawdowns or negotiate a limit increase.',
      items: [],
    });
  } else {
    const cheapest = [...rated].sort((a, b) => a.cost - b.cost || b.availableSAR - a.availableSAR)[0];
    const largest = [...rated].sort((a, b) => b.availableSAR - a.availableSAR)[0];
    const need = upcoming.reduce((s, p) => s + outstandingSAR(p), 0);
    const describe = (x: (typeof rated)[number]) =>
      `${x.f.lender_name}: available ${fmtMoney(x.available, x.f.currency)} · admin fee ${x.f.admin_fee_rate.toFixed(2)}% · avg profit rate ${
        x.avgRate === null ? 'n/a (no history)' : `${x.avgRate.toFixed(2)}%`
      }`;
    const covers = cheapest.availableSAR >= need;
    insights.push({
      key: 'facility',
      category: 'Facility Optimization',
      severity: 'info',
      title: `Recommended: draw from ${cheapest.f.lender_name}`,
      detail:
        need > 0
          ? covers
            ? `Lowest cost facility with headroom; it alone covers the ${sar(need)} due in the next 30 days.`
            : `Lowest cost facility with headroom, but it covers only ${sar(cheapest.availableSAR)} of the ${sar(need)} due in 30 days — top up from ${
                largest.f.id === cheapest.f.id ? 'other lenders' : largest.f.lender_name
              }.`
          : 'Lowest combined cost (admin fee + average historical profit rate) among facilities with available headroom.',
      items: [
        `Lowest cost → ${describe(cheapest)}`,
        ...(largest.f.id !== cheapest.f.id ? [`Highest available → ${describe(largest)}`] : []),
        ...[...rated]
          .sort((a, b) => a.cost - b.cost)
          .filter((x) => x.f.id !== cheapest.f.id && x.f.id !== largest.f.id)
          .slice(0, 3)
          .map((x) => `Alternative → ${describe(x)}`),
      ],
    });
  }

  /* 4. Concentration & maturity risk — >40% of debt within any 7-day window */
  const active = drawdowns
    .filter((d) => drawdownRemaining(d) > 0.005)
    .map((d) => {
      const f = facilities.find((x) => x.id === d.facility_id);
      return { d, f, amountSAR: toSAR(drawdownRemaining(d), f?.currency ?? 'SAR') };
    })
    .sort((a, b) => (a.d.repayment_date < b.d.repayment_date ? -1 : 1));
  const totalDebt = active.reduce((s, x) => s + x.amountSAR, 0);
  if (active.length === 0) {
    insights.push({
      key: 'concentration',
      category: 'Concentration & Maturity Risk',
      severity: 'success',
      title: 'No outstanding bank debt',
      detail: 'There are no active drawdowns maturing.',
      items: [],
    });
  } else {
    let best = { start: active[0].d.repayment_date, end: addDays(active[0].d.repayment_date, 6), sum: 0, count: 0 };
    for (const x of active) {
      const start = x.d.repayment_date;
      const end = addDays(start, 6);
      const inWindow = active.filter((y) => y.d.repayment_date >= start && y.d.repayment_date <= end);
      const sum = inWindow.reduce((s, y) => s + y.amountSAR, 0);
      if (sum > best.sum) best = { start, end, sum, count: inWindow.length };
    }
    const share = totalDebt > 0 ? (best.sum / totalDebt) * 100 : 0;
    const windowItems = active
      .filter((y) => y.d.repayment_date >= best.start && y.d.repayment_date <= best.end)
      .map((y) => `${y.f?.lender_name ?? 'Lender'} — ${fmtMoney(drawdownRemaining(y.d), y.f?.currency)} due ${fmtDate(y.d.repayment_date)}`);
    if (share > 40) {
      insights.push({
        key: 'concentration',
        category: 'Concentration & Maturity Risk',
        severity: 'warning',
        title: `${share.toFixed(0)}% of bank debt matures between ${fmtDate(best.start)} and ${fmtDate(best.end)}`,
        detail:
          active.length === 1
            ? `All outstanding debt (${sar(totalDebt)}) sits in a single drawdown. Plan its refinancing or repayment in advance.`
            : `${sar(best.sum)} of ${sar(totalDebt)} falls due within one 7-day window (${best.count} drawdowns). Consider staggering maturities or pre-arranging rollover.`,
        items: windowItems.slice(0, 6),
      });
    } else {
      insights.push({
        key: 'concentration',
        category: 'Concentration & Maturity Risk',
        severity: 'success',
        title: 'Maturities are well spread',
        detail: `The busiest 7-day window (${fmtDate(best.start)} – ${fmtDate(best.end)}) holds ${share.toFixed(0)}% of ${sar(
          totalDebt,
        )} outstanding debt — below the 40% threshold.`,
        items: [],
      });
    }
  }

  return insights;
}

function InsightsPanel(props: {
  payables: Payable[];
  facilities: Facility[];
  drawdowns: Drawdown[];
  utilizedByFacility: Map<string, number>;
  availableCreditSAR: number;
  payeeName: Map<string, string>;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(props.defaultOpen ?? false);
  const { payables, facilities, drawdowns, utilizedByFacility, availableCreditSAR, payeeName } = props;
  const insights = useMemo(
    () => buildInsights({ payables, facilities, drawdowns, utilizedByFacility, availableCreditSAR, payeeName }),
    [payables, facilities, drawdowns, utilizedByFacility, availableCreditSAR, payeeName],
  );
  const alertCount = insights.filter((i) => i.severity === 'critical' || i.severity === 'warning').length;

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-emerald-50 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">AI Treasury Insights</h2>
            <p className="text-xs text-slate-500">
              Automated analysis of this company&apos;s live payables, facilities and drawdowns
              {alertCount > 0 && (
                <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                  {alertCount} alert{alertCount === 1 ? '' : 's'}
                </span>
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          {open ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {open ? 'Hide Insights' : 'Show Insights'}
        </button>
      </div>

      {open && (
        <div className="grid gap-3 border-t border-indigo-100 bg-white/70 p-4 md:grid-cols-2">
          {insights.map((i) => {
            const st = SEVERITY_STYLES[i.severity];
            const Icon =
              i.severity === 'critical' ? AlertTriangle : i.severity === 'warning' ? AlertTriangle : i.severity === 'success' ? CheckCircle2 : Lightbulb;
            return (
              <div key={i.key} className={`rounded-xl border p-4 ${st.box}`}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${st.chip}`}>{i.category}</span>
                  <Icon className={`h-4 w-4 ${st.icon}`} />
                </div>
                <p className="text-sm font-semibold text-slate-800">{i.title}</p>
                <p className="mt-1 text-xs text-slate-600">{i.detail}</p>
                {i.items.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {i.items.map((t, idx) => (
                      <li key={idx} className="flex gap-1.5">
                        <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${st.dot}`} />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
          <p className="text-[11px] text-slate-400 md:col-span-2">
            Amounts consolidated in SAR equivalent. Insights are generated in the browser from your data using treasury rules; verify before acting.
          </p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Executive dashboard helpers                                         */
/* ------------------------------------------------------------------ */

/** Weighted average financing rate across active drawdowns (weight = outstanding principal, SAR equiv.). */
function computeWeightedRate(
  drawdowns: Drawdown[],
  facilityById: Map<string, Facility>,
): { rate: number; count: number; weight: number } | null {
  let w = 0;
  let x = 0;
  let n = 0;
  for (const d of drawdowns) {
    if (drawdownRemaining(d) <= 0.005) continue;
    const r = drawdownRate(d);
    const weight = toSAR(drawdownUtilized(d) || d.principal_amount, facilityById.get(d.facility_id)?.currency ?? 'SAR');
    if (r === null || weight <= 0) continue;
    x += r * weight;
    w += weight;
    n += 1;
  }
  return w > 0 ? { rate: x / w, count: n, weight: w } : null;
}

interface ObligationBucket {
  key: string;
  label: string;
  hint: string;
  from: string;
  to: string;
  amount: number;
  count: number;
  overdue: number;
  dot: string;
  box: string;
  activeBox: string;
  text: string;
}

/** Groups ALL unpaid obligations (operational + bank) into 4 due-date buckets, SAR equivalent. */
function obligationBuckets(payables: Payable[]): ObligationBucket[] {
  const today = todayISO();
  const buckets: ObligationBucket[] = [
    {
      key: 'b0',
      label: 'Overdue & 0–7 Days',
      hint: 'Immediate cash required',
      from: '',
      to: addDays(today, 7),
      amount: 0,
      count: 0,
      overdue: 0,
      dot: 'bg-red-500',
      box: 'border-red-200 bg-red-50',
      activeBox: 'ring-2 ring-red-400',
      text: 'text-red-700',
    },
    {
      key: 'b1',
      label: '8–30 Days',
      hint: 'Plan funding',
      from: addDays(today, 8),
      to: addDays(today, 30),
      amount: 0,
      count: 0,
      overdue: 0,
      dot: 'bg-amber-500',
      box: 'border-amber-200 bg-amber-50',
      activeBox: 'ring-2 ring-amber-400',
      text: 'text-amber-700',
    },
    {
      key: 'b2',
      label: '31–90 Days',
      hint: 'Medium term',
      from: addDays(today, 31),
      to: addDays(today, 90),
      amount: 0,
      count: 0,
      overdue: 0,
      dot: 'bg-sky-500',
      box: 'border-sky-200 bg-sky-50',
      activeBox: 'ring-2 ring-sky-400',
      text: 'text-sky-700',
    },
    {
      key: 'b3',
      label: '90+ Days',
      hint: 'Long term',
      from: addDays(today, 91),
      to: '',
      amount: 0,
      count: 0,
      overdue: 0,
      dot: 'bg-emerald-500',
      box: 'border-emerald-200 bg-emerald-50',
      activeBox: 'ring-2 ring-emerald-400',
      text: 'text-emerald-700',
    },
  ];
  for (const p of payables) {
    const rem = Math.max(0, p.total_amount - p.paid_amount);
    if (p.status === 'Paid' || rem <= 0.005) continue;
    const days = daysBetween(today, p.due_date);
    const b = buckets[days <= 7 ? 0 : days <= 30 ? 1 : days <= 90 ? 2 : 3];
    b.amount += toSAR(rem, p.currency);
    b.count += 1;
    if (days < 0) b.overdue += 1;
  }
  return buckets;
}

/** Executive figures shared by the KPI bar and the general-report PDF. */
interface ExecSummary {
  availableCredit: number;
  upcoming: number;
  coverage: number;
  weightedRate: number | null;
  utilizationPct: number;
  individualPrincipal: number;
  individualNetProfit: number;
  individualActiveTranches: number;
  individualFinanciers: number;
}

/** Unified obligations maturity ladder; clicking a bucket filters the table to its due dates. */
function ObligationsLadder({
  buckets,
  activeKey,
  onSelect,
}: {
  buckets: ObligationBucket[];
  activeKey: string | null;
  onSelect: (b: ObligationBucket | null) => void;
}) {
  const [ladderOpen, toggleLadderOpen] = useSectionOpen('obligationsLadder');
  const total = buckets.reduce((s, b) => s + b.amount, 0);
  const count = buckets.reduce((s, b) => s + b.count, 0);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className={`flex flex-wrap items-center justify-between gap-2 ${ladderOpen ? 'mb-3' : ''}`}>
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <Layers className="h-4 w-4 text-emerald-600" /> Unified Obligations Maturity Ladder
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-slate-500">
            {count} unpaid obligation{count === 1 ? '' : 's'} · {fmtMoney(total, 'SAR')} (operational + bank, SAR equiv.)
          </p>
          <SectionToggle open={ladderOpen} onToggle={toggleLadderOpen} label="Unified Obligations Maturity Ladder" />
        </div>
      </div>
      {ladderOpen && (
        <>
          {total > 0 && (
            <div className="mb-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
              {buckets.map((b) => (b.amount > 0 ? <div key={b.key} className={`h-full ${b.dot}`} style={{ width: `${(b.amount / total) * 100}%` }} /> : null))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {buckets.map((b) => {
              const active = activeKey === b.key;
              return (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => onSelect(active ? null : b)}
                  className={`rounded-xl border p-3 text-left transition hover:shadow-md ${b.box} ${active ? b.activeBox : ''}`}
                  title={active ? 'Click to clear this filter' : 'Click to filter the table to these due dates'}
                >
                  <p className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${b.text}`}>
                    <span className={`h-2 w-2 shrink-0 rounded-full ${b.dot}`} /> {b.label}
                  </p>
                  <p className="mt-1 break-words text-base font-bold text-slate-800 sm:text-lg">{fmtMoney(b.amount, 'SAR')}</p>
                  <p className="text-xs text-slate-600">
                    {b.count} item{b.count === 1 ? '' : 's'} · {total > 0 ? ((b.amount / total) * 100).toFixed(0) : 0}%
                    {b.overdue > 0 && <span className="font-semibold text-red-600"> · {b.overdue} overdue</span>}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{active ? 'Filtering table · click to clear' : b.hint}</p>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/** "Obligations by Category" strip + concentration risk badges (unpaid obligations, SAR equiv.). */
function CategoryConcentrationStrip({
  payables,
  categoryName,
  partyName,
  activeCategory,
  onCategory,
}: {
  payables: Payable[];
  categoryName: Map<string, string>;
  partyName: (p: Payable) => string;
  activeCategory: string | null;
  onCategory: (name: string | null) => void;
}) {
  const { cats, total, risks } = useMemo(() => {
    const byCat = new Map<string, number>();
    const byParty = new Map<string, number>();
    let sum = 0;
    for (const p of payables) {
      const rem = Math.max(0, p.total_amount - p.paid_amount);
      if (p.status === 'Paid' || rem <= 0.005) continue;
      const v = toSAR(rem, p.currency);
      const cat = categoryName.get(p.category_id ?? '') ?? '— None —';
      byCat.set(cat, (byCat.get(cat) ?? 0) + v);
      const party = partyName(p);
      byParty.set(party, (byParty.get(party) ?? 0) + v);
      sum += v;
    }
    const sorted = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 6);
    const rest = sorted.slice(6).reduce((s, [, v]) => s + v, 0);
    const list = top.map(([name, v]) => ({ name, v, other: false }));
    if (rest > 0) list.push({ name: `Others (${sorted.length - 6})`, v: rest, other: true });
    const riskList = [...byParty.entries()]
      .filter(([, v]) => sum > 0 && v / sum > 0.35)
      .sort((a, b) => b[1] - a[1])
      .map(([name, v]) => ({ name, share: (v / sum) * 100, v }));
    return { cats: list, total: sum, risks: riskList };
  }, [payables, categoryName, partyName]);

  const [catOpen, toggleCatOpen] = useSectionOpen('obligationsByCategory');
  if (total <= 0) return null;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className={`flex flex-wrap items-center justify-between gap-2 ${catOpen ? 'mb-3' : ''}`}>
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <PieChart className="h-4 w-4 text-emerald-600" /> Obligations by Category
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-2">
            {risks.length === 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> No payee/bank above 35%
              </span>
            ) : (
              risks.map((r) => (
                <span
                  key={r.name}
                  className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-600/20"
                  title={`${fmtMoney(r.v, 'SAR')} of ${fmtMoney(total, 'SAR')} unpaid obligations`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" /> Concentration Risk: {r.name} {r.share.toFixed(0)}%
                </span>
              ))
            )}
          </div>
          <SectionToggle open={catOpen} onToggle={toggleCatOpen} label="Obligations by Category" />
        </div>
      </div>
      {catOpen && (
        <>
          <div className="mb-3 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            {cats.map((c, i) => (
              <div key={c.name} className={`h-full ${CAT_COLORS[i % CAT_COLORS.length]}`} style={{ width: `${(c.v / total) * 100}%` }} title={c.name} />
            ))}
          </div>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
            {cats.map((c, i) => {
              const active = activeCategory === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  disabled={c.other}
                  onClick={() => onCategory(active ? null : c.name)}
                  className={`min-w-[150px] shrink-0 rounded-xl border px-3 py-2 text-left transition ${
                    active ? 'border-indigo-300 bg-indigo-50 ring-2 ring-indigo-300' : 'border-slate-200 bg-slate-50 hover:bg-white'
                  } disabled:cursor-default`}
                  title={c.other ? undefined : active ? 'Click to clear category filter' : 'Click to filter the table to this category'}
                >
                  <p className="flex items-center gap-1.5 truncate text-xs font-semibold text-slate-600">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${CAT_COLORS[i % CAT_COLORS.length]}`} />
                    <span className="truncate">{c.name}</span>
                  </p>
                  <p className="text-sm font-bold text-slate-800">{fmtMoney(c.v, 'SAR')}</p>
                  <p className="text-xs text-slate-500">{((c.v / total) * 100).toFixed(1)}% of unpaid</p>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

const CAT_COLORS = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-sky-500', 'bg-rose-500', 'bg-violet-500', 'bg-slate-400'];

/* ------------------------------------------------------------------ */
/* Visual Analytics — pure SVG / Tailwind charts (no chart libraries) */
/* ------------------------------------------------------------------ */

/* Chart palette (validated: CVD-safe adjacent pairs; low-contrast fills always carry visible labels) */
const CH = {
  utilized: '#6366f1', // indigo-500
  available: '#10b981', // emerald-500
  bank: '#6366f1', // indigo-500
  operational: '#f59e0b', // amber-500
  magnitude: '#6366f1', // single hue for category ranking
  track: '#e2e8f0', // slate-200
  grid: '#e2e8f0',
};

type TipState = { x: number; y: number; title: string; lines: string[] } | null;

/** Lightweight hover/tap tooltip anchored inside a relative container. */
function useChartTooltip() {
  const [tip, setTip] = useState<TipState>(null);
  const show = (e: { clientX: number; clientY: number; currentTarget: Element }, title: string, lines: string[]) => {
    const host = (e.currentTarget as Element).closest('[data-chart-host]') as HTMLElement | null;
    if (!host) return;
    const r = host.getBoundingClientRect();
    const half = Math.min(120, r.width / 2);
    setTip({ x: Math.min(Math.max(e.clientX - r.left, half), r.width - half), y: e.clientY - r.top, title, lines });
  };
  const hide = () => setTip(null);
  const node = tip ? (
    <div
      className="pointer-events-none absolute z-10 w-max max-w-[240px] -translate-x-1/2 -translate-y-full rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-xl"
      style={{ left: tip.x, top: tip.y - 10 }}
      role="tooltip"
    >
      <p className="font-semibold">{tip.title}</p>
      {tip.lines.map((l) => (
        <p key={l} className="text-slate-200">
          {l}
        </p>
      ))}
    </div>
  ) : null;
  return { show, hide, node };
}

function ChartCard({ title, subtitle, icon, children }: { title: string; subtitle?: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h4 className="flex items-center gap-2 text-sm font-bold text-slate-800">
        {icon}
        {title}
      </h4>
      {subtitle && <p className="mb-3 mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      {children}
    </section>
  );
}

function LegendDot({ color, label, value, stacked = false }: { color: string; label: string; value?: string; stacked?: boolean }) {
  const swatch = <span className="mt-0.5 h-3 w-3 shrink-0 rounded-sm ring-1 ring-inset ring-slate-300/60" style={{ background: color }} />;
  if (stacked) {
    return (
      <div className="flex items-start gap-2 text-xs text-slate-600">
        {swatch}
        <div className="min-w-0">
          <p>{label}</p>
          {value && <p className="whitespace-nowrap text-sm font-semibold text-slate-800">{value}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 text-xs text-slate-600">
      {swatch}
      <span className="whitespace-nowrap">{label}</span>
      {value && <span className="ml-auto whitespace-nowrap font-semibold text-slate-800">{value}</span>}
    </div>
  );
}

/** Chart 1 — overall utilization donut. */
function UtilizationDonut({ utilized, available }: { utilized: number; available: number }) {
  const t = useChartTooltip();
  const total = utilized + available;
  const pct = total > 0 ? (utilized / total) * 100 : 0;
  const R = 80;
  const C = 2 * Math.PI * R;
  const gap = total > 0 && utilized > 0 && available > 0 ? 3 : 0;
  const uLen = total > 0 ? Math.max(0, (utilized / total) * C - gap) : 0;
  const aLen = total > 0 ? Math.max(0, (available / total) * C - gap) : 0;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative w-48 shrink-0" data-chart-host onMouseLeave={t.hide}>
        <svg viewBox="0 0 200 200" className="w-full" role="img" aria-label={`Utilization ${pct.toFixed(1)}%`}>
          <circle cx="100" cy="100" r={R} fill="none" stroke={CH.track} strokeWidth="22" />
          {total > 0 && (
            <g transform="rotate(-90 100 100)">
              <circle
                cx="100"
                cy="100"
                r={R}
                fill="none"
                stroke={CH.utilized}
                strokeWidth="22"
                strokeDasharray={`${uLen} ${C - uLen}`}
                className="cursor-pointer transition-opacity hover:opacity-80"
                onMouseMove={(e) => t.show(e, 'Utilized Credit', [fmtMoney(utilized, 'SAR'), `${pct.toFixed(1)}% of total limits`])}
                onClick={(e) => t.show(e, 'Utilized Credit', [fmtMoney(utilized, 'SAR'), `${pct.toFixed(1)}% of total limits`])}
              />
              <circle
                cx="100"
                cy="100"
                r={R}
                fill="none"
                stroke={CH.available}
                strokeWidth="22"
                strokeDasharray={`${aLen} ${C - aLen}`}
                strokeDashoffset={-(uLen + gap)}
                className="cursor-pointer transition-opacity hover:opacity-80"
                onMouseMove={(e) => t.show(e, 'Available Credit', [fmtMoney(available, 'SAR'), `${(100 - pct).toFixed(1)}% headroom`])}
                onClick={(e) => t.show(e, 'Available Credit', [fmtMoney(available, 'SAR'), `${(100 - pct).toFixed(1)}% headroom`])}
              />
            </g>
          )}
          <text x="100" y="98" textAnchor="middle" className="fill-slate-900" style={{ fontSize: 30, fontWeight: 800 }}>
            {pct.toFixed(1)}%
          </text>
          <text x="100" y="120" textAnchor="middle" className="fill-slate-500" style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1 }}>
            UTILIZED
          </text>
        </svg>
        {t.node}
      </div>
      <div className="w-full space-y-2">
        <LegendDot stacked color={CH.utilized} label="Utilized Credit" value={fmtMoney(utilized, 'SAR')} />
        <LegendDot stacked color={CH.available} label="Available Credit" value={fmtMoney(available, 'SAR')} />
        <div className="border-t border-slate-100 pt-2">
          <LegendDot stacked color={CH.track} label="Total Limits" value={fmtMoney(total, 'SAR')} />
        </div>
      </div>
    </div>
  );
}

/** Chart 2 — per-lender limit / utilized / available bars on a common SAR scale. */
function LenderBars({ facilities, utilizedByFacility }: { facilities: Facility[]; utilizedByFacility: Map<string, number> }) {
  const t = useChartTooltip();
  const rows = facilities
    .map((f) => {
      const limit = toSAR(f.total_limit, f.currency);
      const used = Math.min(limit, toSAR(utilizedByFacility.get(f.id) ?? 0, f.currency));
      return { f, limit, used, avail: f.is_frozen ? 0 : Math.max(0, limit - used), pct: limit > 0 ? (used / limit) * 100 : 0 };
    })
    .sort((a, b) => b.limit - a.limit);
  const max = Math.max(1, ...rows.map((r) => r.limit));
  if (rows.length === 0) return <p className="py-6 text-center text-sm text-slate-400">No facilities recorded.</p>;
  return (
    <div className="relative space-y-3" data-chart-host onMouseLeave={t.hide}>
      {rows.map((r) => {
        const lines = [
          `Limit: ${fmtMoney(r.f.total_limit, r.f.currency)}`,
          `Utilized: ${fmtMoney(utilizedByFacility.get(r.f.id) ?? 0, r.f.currency)} (${r.pct.toFixed(1)}%)`,
          r.f.is_frozen
            ? `Available: ${fmtMoney(0, r.f.currency)} (${FROZEN_LABEL}${r.f.freeze_reason ? ` — ${r.f.freeze_reason}` : ''})`
            : `Available: ${fmtMoney(r.f.total_limit - (utilizedByFacility.get(r.f.id) ?? 0), r.f.currency)}`,
          `Admin fee: ${r.f.admin_fee_rate.toFixed(2)}%`,
        ];
        return (
          <div key={r.f.id}>
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                {r.f.lender_name}
                {r.f.is_frozen && <Snowflake className="h-3.5 w-3.5 text-sky-600" aria-label={FROZEN_LABEL} />}
              </span>
              <span className="text-slate-500">
                {r.pct.toFixed(1)}% used · fee {r.f.admin_fee_rate.toFixed(2)}% · <span className="font-semibold text-slate-700">{fmtMoney(r.avail, 'SAR')} free</span>
              </span>
            </div>
            <div
              className="flex h-4 cursor-pointer gap-[2px] overflow-hidden rounded"
              style={{ width: `${(r.limit / max) * 100}%`, background: CH.track }}
              onMouseMove={(e) => t.show(e, r.f.lender_name, lines)}
              onClick={(e) => t.show(e, r.f.lender_name, lines)}
            >
              {r.used > 0 && <div className="h-full" style={{ width: `${(r.used / r.limit) * 100}%`, background: CH.utilized }} />}
              {r.avail > 0 && <div className="h-full" style={{ width: `${(r.avail / r.limit) * 100}%`, background: CH.available }} />}
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-4 pt-1">
        <LegendDot color={CH.utilized} label="Active Utilized" />
        <LegendDot color={CH.available} label="Available Balance" />
        <LegendDot color={CH.track} label="Total Limit (bar length, SAR equiv.)" />
      </div>
      {t.node}
    </div>
  );
}

/** Chart 3 — stacked maturity timeline: bank repayments vs operational payables per bucket. */
function MaturityStackedChart({ payables }: { payables: Payable[] }) {
  const t = useChartTooltip();
  const data = useMemo(() => {
    const today = todayISO();
    const labels = ['Overdue & 0–7d', '8–30d', '31–90d', '90+d'];
    const rows = labels.map((label) => ({ label, bank: 0, ops: 0, nBank: 0, nOps: 0 }));
    for (const p of payables) {
      const rem = Math.max(0, p.total_amount - p.paid_amount);
      if (p.status === 'Paid' || rem <= 0.005) continue;
      const d = daysBetween(today, p.due_date);
      const row = rows[d <= 7 ? 0 : d <= 30 ? 1 : d <= 90 ? 2 : 3];
      const v = toSAR(rem, p.currency);
      if (p.is_bank_repayment) {
        row.bank += v;
        row.nBank += 1;
      } else {
        row.ops += v;
        row.nOps += 1;
      }
    }
    return rows;
  }, [payables]);
  const max = Math.max(1, ...data.map((r) => r.bank + r.ops));
  const W = 400;
  const H = 230;
  const top = 26;
  const bottom = 30;
  const left = 8;
  const plotH = H - top - bottom;
  const slot = (W - left * 2) / data.length;
  const bw = Math.min(56, slot * 0.5);
  const y = (v: number) => (v / max) * plotH;
  const total = data.reduce((s, r) => s + r.bank + r.ops, 0);
  if (total <= 0) return <p className="py-6 text-center text-sm text-slate-400">No unpaid obligations.</p>;
  return (
    <div className="relative" data-chart-host onMouseLeave={t.hide}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Unpaid obligations by maturity bucket">
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} x1={left} x2={W - left} y1={top + plotH - plotH * g} y2={top + plotH - plotH * g} stroke={CH.grid} strokeWidth="1" strokeDasharray="3 4" />
        ))}
        <line x1={left} x2={W - left} y1={top + plotH} y2={top + plotH} stroke="#94a3b8" strokeWidth="1" />
        {data.map((r, i) => {
          const cx = left + slot * i + slot / 2;
          const x = cx - bw / 2;
          const hBank = y(r.bank);
          const hOps = y(r.ops);
          const gap = hBank > 0 && hOps > 0 ? 2 : 0;
          const base = top + plotH;
          const lines = [
            `Bank repayments: ${fmtMoney(r.bank, 'SAR')} (${r.nBank})`,
            `Operational: ${fmtMoney(r.ops, 'SAR')} (${r.nOps})`,
            `Total: ${fmtMoney(r.bank + r.ops, 'SAR')} · ${((100 * (r.bank + r.ops)) / total).toFixed(1)}%`,
          ];
          return (
            <g
              key={r.label}
              className="cursor-pointer"
              onMouseMove={(e) => t.show(e, r.label, lines)}
              onClick={(e) => t.show(e, r.label, lines)}
            >
              <rect x={cx - slot / 2} y={top} width={slot} height={plotH} fill="transparent" />
              {hBank > 0 && <path d={barPath(x, base - hBank, bw, hBank, hOps > 0 ? 0 : 4)} fill={CH.bank} />}
              {hOps > 0 && <path d={barPath(x, base - hBank - gap - hOps, bw, hOps, 4)} fill={CH.operational} />}
              <text x={cx} y={base - hBank - gap - hOps - 6} textAnchor="middle" className="fill-slate-700" style={{ fontSize: 11, fontWeight: 700 }}>
                {compactMoney(r.bank + r.ops)}
              </text>
              <text x={cx} y={H - 10} textAnchor="middle" className="fill-slate-500" style={{ fontSize: 11, fontWeight: 600 }}>
                {r.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap gap-4">
        <LegendDot color={CH.bank} label="Bank Repayments" value={fmtMoney(data.reduce((s, r) => s + r.bank, 0), 'SAR')} />
        <LegendDot color={CH.operational} label="Operational Payables" value={fmtMoney(data.reduce((s, r) => s + r.ops, 0), 'SAR')} />
      </div>
      {t.node}
    </div>
  );
}

/** Bar path with rounded top corners only (data end), flat at the baseline. */
const barPath = (x: number, yTop: number, w: number, h: number, r: number): string => {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${yTop + h} V${yTop + rr} Q${x},${yTop} ${x + rr},${yTop} H${x + w - rr} Q${x + w},${yTop} ${x + w},${yTop + rr} V${yTop + h} Z`;
};

const compactMoney = (n: number): string =>
  new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

/** Chart 4 — category ranking with horizontal percentage bars. */
function CategoryBars({ payables, categoryName }: { payables: Payable[]; categoryName: Map<string, string> }) {
  const t = useChartTooltip();
  const { rows, total } = useMemo(() => {
    const m = new Map<string, { v: number; n: number }>();
    let sum = 0;
    for (const p of payables) {
      const rem = Math.max(0, p.total_amount - p.paid_amount);
      if (p.status === 'Paid' || rem <= 0.005) continue;
      const v = toSAR(rem, p.currency);
      const k = categoryName.get(p.category_id ?? '') ?? '— None —';
      const cur = m.get(k) ?? { v: 0, n: 0 };
      m.set(k, { v: cur.v + v, n: cur.n + 1 });
      sum += v;
    }
    const sorted = [...m.entries()].sort((a, b) => b[1].v - a[1].v);
    const top = sorted.slice(0, 7).map(([name, x]) => ({ name, ...x }));
    const rest = sorted.slice(7);
    if (rest.length) top.push({ name: `Others (${rest.length})`, v: rest.reduce((s, [, x]) => s + x.v, 0), n: rest.reduce((s, [, x]) => s + x.n, 0) });
    return { rows: top, total: sum };
  }, [payables, categoryName]);
  if (total <= 0) return <p className="py-6 text-center text-sm text-slate-400">No unpaid obligations.</p>;
  const max = Math.max(...rows.map((r) => r.v));
  return (
    <div className="relative space-y-2.5" data-chart-host onMouseLeave={t.hide}>
      {rows.map((r, i) => {
        const share = (r.v / total) * 100;
        const lines = [fmtMoney(r.v, 'SAR'), `${share.toFixed(1)}% of unpaid obligations`, `${r.n} item${r.n === 1 ? '' : 's'}`];
        return (
          <div key={r.name} onMouseMove={(e) => t.show(e, r.name, lines)} onClick={(e) => t.show(e, r.name, lines)} className="cursor-pointer">
            <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
              <span className="min-w-0 truncate font-semibold text-slate-700">
                <span className="mr-1 text-slate-400">{i + 1}.</span>
                {r.name}
              </span>
              <span className="shrink-0 text-slate-500">
                <span className="font-semibold text-slate-800">{fmtMoney(r.v, 'SAR')}</span> · {share.toFixed(1)}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded" style={{ background: CH.track }}>
              <div className="h-full rounded" style={{ width: `${(r.v / max) * 100}%`, background: CH.magnitude, opacity: 1 - i * 0.07 }} />
            </div>
          </div>
        );
      })}
      {t.node}
    </div>
  );
}

function VisualAnalyticsModal({
  companyName,
  facilities,
  utilizedByFacility,
  payables,
  categoryName,
  onClose,
}: {
  companyName: string;
  facilities: Facility[];
  utilizedByFacility: Map<string, number>;
  payables: Payable[];
  categoryName: Map<string, string>;
  onClose: () => void;
}) {
  const utilized = facilities.reduce((s, f) => s + toSAR(Math.min(f.total_limit, utilizedByFacility.get(f.id) ?? 0), f.currency), 0);
  const usable = facilities.reduce((s, f) => s + toSAR(effectiveAvailable(f, utilizedByFacility.get(f.id) ?? 0), f.currency), 0);
  return (
    <Modal title={`Visual Analytics — ${companyName}`} icon={<BarChart3 className="h-5 w-5 text-indigo-600" />} onClose={onClose} wide>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Overall Credit Facility Utilization" subtitle="Utilized vs available across all lenders" icon={<PieChart className="h-4 w-4 text-indigo-600" />}>
          <UtilizationDonut utilized={utilized} available={usable} />
        </ChartCard>
        <ChartCard title="Facilities Breakdown by Lender" subtitle="Bar length = total limit; hover for exact figures" icon={<Landmark className="h-4 w-4 text-indigo-600" />}>
          <LenderBars facilities={facilities} utilizedByFacility={utilizedByFacility} />
        </ChartCard>
        <ChartCard title="Upcoming Obligations & Debt Maturity" subtitle="All unpaid obligations by due window" icon={<CalendarClock className="h-4 w-4 text-indigo-600" />}>
          <MaturityStackedChart payables={payables} />
        </ChartCard>
        <ChartCard title="Obligations by Category" subtitle="Top categories by remaining amount" icon={<Tags className="h-4 w-4 text-indigo-600" />}>
          <CategoryBars payables={payables} categoryName={categoryName} />
        </ChartCard>
      </div>
      <p className="mt-3 text-[11px] text-slate-400">All amounts in SAR equivalent (fixed FX rates). Hover or tap a chart element for exact values.</p>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Tab 1 — Accounts Payable                                            */
/* ------------------------------------------------------------------ */

function PayablesTab({
  companyName,
  execSummary,
  companyId,
  userId,
  canWrite,
  payees,
  categories,
  payables,
  facilities,
  drawdowns,
  reload,
  notify,
}: {
  companyId: string;
  userId: string;
  canWrite: boolean;
  payees: NamedItem[];
  categories: NamedItem[];
  payables: Payable[];
  facilities: Facility[];
  drawdowns: Drawdown[];
  reload: () => Promise<void>;
  notify: Notify;
  companyName: string;
  execSummary: ExecSummary;
}) {
  const [payeeId, setPayeeId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [dueDate, setDueDate] = useState(todayISO());
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('SAR');
  const [description, setDescription] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurInterval, setRecurInterval] = useState<RecurringInterval>('Monthly');
  // Auto-draft of the "New Payable" form (survives reloads / tab switches).
  const payableDraft = useFormDraft(
    'newPayable',
    { companyId, payeeId, categoryId, dueDate, amount, currency, description, isRecurring, recurInterval },
    (d) => {
      if (d.companyId !== companyId) return;
      setPayeeId(d.payeeId);
      setCategoryId(d.categoryId);
      setDueDate(d.dueDate);
      setAmount(d.amount);
      setCurrency(d.currency);
      setDescription(d.description);
      setIsRecurring(d.isRecurring);
      setRecurInterval(d.recurInterval);
    },
  );
  const resetPayableForm = () => {
    setPayeeId('');
    setCategoryId('');
    setDueDate(todayISO());
    setAmount('');
    setCurrency('SAR');
    setDescription('');
    setIsRecurring(false);
    setRecurInterval('Monthly');
  };
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [hidePaid, setHidePaid] = useState(true);
  const [viewMode, setViewMode] = usePaymentsViewMode();
  const [newPayableOpen, toggleNewPayableOpen] = useSectionOpen('newPayable');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const toggleExpanded = (id: string) =>
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const [syncing, setSyncing] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [payTarget, setPayTarget] = useState<Payable | null>(null);
  const [editTarget, setEditTarget] = useState<Payable | null>(null);


  // Reset selections when the company changes (not on first mount, so a restored draft is kept).
  const prevCompanyRef = useRef(companyId);
  useEffect(() => {
    if (prevCompanyRef.current === companyId) return;
    prevCompanyRef.current = companyId;
    setPayeeId('');
    setCategoryId('');
  }, [companyId]);

  const payeeName = useMemo(() => new Map(payees.map((p) => [p.id, p.name])), [payees]);
  const categoryName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const usedPayeeIds = useMemo(() => new Set(payables.map((p) => p.payee_id).filter((x): x is string => !!x)), [payables]);
  const usedCategoryIds = useMemo(
    () => new Set(payables.map((p) => p.category_id).filter((x): x is string => !!x)),
    [payables],
  );

  const facilityById = useMemo(() => new Map(facilities.map((f) => [f.id, f])), [facilities]);
  const drawdownById = useMemo(() => new Map(drawdowns.map((d) => [d.id, d])), [drawdowns]);

  /** Display name: lender for bank repayments, payee otherwise. */
  const partyName = useCallback(
    (p: Payable): string => {
      if (p.drawdown_id) {
        const d = drawdownById.get(p.drawdown_id);
        const f = d ? facilityById.get(d.facility_id) : undefined;
        if (f) return f.lender_name;
      }
      return payeeName.get(p.payee_id ?? '') ?? '—';
    },
    [drawdownById, facilityById, payeeName],
  );

  // Bank logos: first facility logo per lender name (case-insensitive), same rule as the Facilities tab.
  const logoByLender = useMemo(() => {
    const m = new Map<string, string>();
    for (const f of facilities) {
      const u = safeLogoUrl(f.logo_url);
      const k = f.lender_name.trim().toLowerCase();
      if (u && k && !m.has(k)) m.set(k, u);
    }
    return m;
  }, [facilities]);
  /** True when the row is a bank repayment (flagged, or linked to a drawdown). */
  const isBankRow = (p: Payable): boolean => p.is_bank_repayment || !!p.drawdown_id;
  /**
   * Bank logo for a bank repayment: drawdown → facility logo, else the lender-name match
   * (also covers repayments whose payee is just named after the bank). null for operational payees.
   */
  const partyLogo = useCallback(
    (p: Payable): string | null => {
      if (!p.is_bank_repayment && !p.drawdown_id) return null;
      const d = p.drawdown_id ? drawdownById.get(p.drawdown_id) : undefined;
      const f = d ? facilityById.get(d.facility_id) : undefined;
      return safeLogoUrl(f?.logo_url) ?? logoByLender.get(partyName(p).trim().toLowerCase()) ?? null;
    },
    [drawdownById, facilityById, logoByLender, partyName],
  );

  /** Active drawdowns that have no linked row in the unified schedule yet (e.g. created before the sync feature). */
  const unsyncedDrawdowns = useMemo(() => {
    const linked = new Set(payables.map((p) => p.drawdown_id).filter((x): x is string => !!x));
    return drawdowns.filter((d) => !d.is_repaid && !linked.has(d.id));
  }, [payables, drawdowns]);
  /** Bank repayment rows saved before categories were assigned to them. */
  const uncategorizedBank = useMemo(() => payables.filter((p) => p.is_bank_repayment && !p.category_id), [payables]);
  const syncCount = unsyncedDrawdowns.length + uncategorizedBank.length;

  const syncBankRepayments = async () => {
    setSyncing(true);
    let created = 0;
    let categorized = 0;
    try {
      const bankCategoryId = await ensureCategoryId(companyId, BANK_CATEGORY_NAME, categories);
      for (const d of unsyncedDrawdowns) {
        const f = facilityById.get(d.facility_id);
        if (!f) continue;
        await insertBankRepaymentPayable(d, f, payees, userId, bankCategoryId);
        created += 1;
      }
      if (uncategorizedBank.length > 0) {
        const { error } = await supabase
          .from('payables')
          .update({ category_id: bankCategoryId })
          .in(
            'id',
            uncategorizedBank.map((p) => p.id),
          );
        if (error) throw error;
        categorized = uncategorizedBank.length;
      }
      notify(`Bank repayments synced: ${created} added to the schedule, ${categorized} assigned to "${BANK_CATEGORY_NAME}".`);
    } catch (err) {
      notify(`Sync stopped after ${created} item(s): ${errorMessage(err)}`, 'error');
    } finally {
      setSyncing(false);
      await reload();
    }
  };

  const today = todayISO();
  const payFilters = useColumnFilters();

  const payCols = useMemo<ColumnDef<Payable>[]>(
    () => [
      { key: 'due', label: 'Due Date', kind: 'date', get: (p) => p.due_date },
      {
        key: 'countdown',
        label: 'Countdown',
        kind: 'set',
        get: (p) => {
          if (p.status === 'Paid') return 'Settled';
          const d = daysBetween(today, p.due_date);
          if (d < 0) return 'Overdue';
          if (d === 0) return 'Due Today';
          return d <= 7 ? 'Due ≤ 7 Days' : 'Due > 7 Days';
        },
      },
      { key: 'type', label: 'Type', kind: 'set', get: (p) => (p.is_bank_repayment ? 'Bank Financing' : 'Operational Payable') },
      { key: 'party', label: 'Payee / Lender', kind: 'set', get: (p) => partyName(p) },
      { key: 'category', label: 'Category', kind: 'set', get: (p) => categoryName.get(p.category_id ?? '') ?? '— None —' },
      { key: 'description', label: 'Description', kind: 'set', get: (p) => p.description },
      { key: 'total', label: 'Total', kind: 'range', get: (p) => p.total_amount },
      { key: 'outstanding', label: 'Outstanding', kind: 'range', get: (p) => Math.max(0, p.total_amount - p.paid_amount) },
      { key: 'status', label: 'Status', kind: 'set', get: (p) => p.status },
    ],
    [today, partyName, categoryName],
  );
  const pc = useMemo(() => Object.fromEntries(payCols.map((c) => [c.key, c])) as Record<string, ColumnDef<Payable>>, [payCols]);

  /** Rows after the global search + "hide paid" toggle (source for the filter value lists). */
  const baseRows = useMemo(() => {
    const unpaidFirst = payables.filter((p) => (hidePaid ? p.status !== 'Paid' : true));
    return filterBySearch(unpaidFirst, search, (p) => {
      const dd = p.drawdown_id ? drawdownById.get(p.drawdown_id) : undefined;
      return [
        partyName(p),
        p.is_bank_repayment ? 'bank financing bank' : 'operational payable vendor',
        categoryName.get(p.category_id ?? '') ?? '',
        Math.max(0, p.total_amount - p.paid_amount),
        countdownText(p.due_date, p.status),
        p.is_recurring ? 'recurring' : '',
        dd?.notes,
        dd?.bank_reference_no,
        dd?.principal_amount,
        dd?.repayment_amount,
      ];
    });
  }, [payables, hidePaid, search, partyName, categoryName, drawdownById]);

  const visible = useMemo(
    () =>
      applyColumnFilters(baseRows, payCols, payFilters.state).sort((a, b) =>
        a.due_date === b.due_date ? a.id.localeCompare(b.id) : a.due_date < b.due_date ? -1 : 1,
      ),
    [baseRows, payCols, payFilters.state],
  );

  /* Executive views (always computed from ALL unpaid obligations, not the filtered table) */
  const buckets = useMemo(() => obligationBuckets(payables), [payables]);
  const dueFilter = payFilters.state.due;
  const activeBucket =
    dueFilter && dueFilter.kind === 'date' ? buckets.find((b) => b.label === dueFilter.preset && b.from === dueFilter.from && b.to === dueFilter.to)?.key ?? null : null;
  const selectBucket = (b: ObligationBucket | null) => {
    payFilters.setCol('due', b ? { kind: 'date', from: b.from, to: b.to, preset: b.label } : undefined);
  };
  const catFilter = payFilters.state.category;
  const activeCategory = catFilter && catFilter.kind === 'set' && catFilter.values.length === 1 ? catFilter.values[0] : null;

  const searchChip = search.trim() ? [{ key: '__search', label: `Search: "${search.trim()}"`, onRemove: () => setSearch('') }] : [];
  const clearAll = () => {
    payFilters.clearAll();
    setSearch('');
  };
  const activePf = [
    ...(hidePaid ? ['Hide paid items'] : []),
    ...(search.trim() ? [`Search: "${search.trim()}"`] : []),
    ...filterSummary(payCols, payFilters.state),
  ];

  const exportRows = (): Cell[][] =>
    visible.map((p) => [
      p.due_date,
      countdownText(p.due_date, p.status),
      p.is_bank_repayment ? 'Bank Financing' : 'Operational Payable',
      partyName(p),
      categoryName.get(p.category_id ?? '') ?? '',
      p.description,
      p.currency,
      round2(p.total_amount),
      round2(p.paid_amount),
      round2(Math.max(0, p.total_amount - p.paid_amount)),
      p.status,
    ]);
  const exportHeaders = ['Due Date', 'Countdown', 'Type', 'Payee / Lender', 'Category', 'Statement', 'Currency', 'Total', 'Paid', 'Outstanding', 'Status'];
  const onExcel = () =>
    exportCSV(`Salaba_${fileSlug(companyName)}_Payments_${todayISO()}.csv`, exportHeaders, [
      ...exportRows(),
      [],
      [`Executive Summary as of ${todayISO()} (SAR equivalent)`],
      ['Available Credit Facilities', '', '', '', '', '', '', round2(execSummary.availableCredit)],
      ['30-Day Obligations', '', '', '', '', '', '', round2(execSummary.upcoming)],
      ['Active Individual Principal', '', '', '', '', '', '', round2(execSummary.individualPrincipal)],
      ['Net Accrued Profit (Individuals, unpaid)', '', '', '', '', '', '', round2(execSummary.individualNetProfit)],
    ]);
  const onPdf = () => {
    const ok = exportPDF({
      title: 'All Payments & Bank Repayments',
      company: companyName,
      filters: activePf,
      headers: exportHeaders,
      rows: exportRows(),
      numericCols: [7, 8, 9],
      bank: { col: 3, logos: visible.map((p) => partyLogo(p)), plain: visible.map((p) => !isBankRow(p)) },
      summary: [
        {
          title: 'Executive Treasury Summary (SAR equivalent)',
          cards: [
            { label: 'Available Credit Facilities', value: fmtMoney(execSummary.availableCredit, 'SAR'), sub: `Utilization ${execSummary.utilizationPct.toFixed(1)}%` },
            { label: '30-Day Obligations', value: fmtMoney(execSummary.upcoming, 'SAR'), sub: 'Incl. overdue' },
            {
              label: execSummary.coverage >= 0 ? 'Net Liquidity Surplus' : 'Net Liquidity Shortfall',
              value: `${execSummary.coverage >= 0 ? '+' : '−'}${fmtMoney(Math.abs(execSummary.coverage), 'SAR')}`,
              tone: execSummary.coverage >= 0 ? 'good' : 'bad',
            },
            { label: 'Weighted Avg Debt Cost', value: execSummary.weightedRate === null ? '—' : `${execSummary.weightedRate.toFixed(2)}%`, sub: 'Active drawdowns' },
            { label: 'Total Unpaid Obligations', value: fmtMoney(buckets.reduce((s2, b) => s2 + b.amount, 0), 'SAR'), sub: `${buckets.reduce((s2, b) => s2 + b.count, 0)} items` },
          ],
        },
        {
          title: 'Unified Obligations Maturity Ladder',
          cards: buckets.map((b, i) => ({
            label: b.label,
            value: fmtMoney(b.amount, 'SAR'),
            sub: `${b.count} item(s)${b.overdue ? ` · ${b.overdue} overdue` : ''}`,
            tone: i === 0 && b.amount > 0 ? ('bad' as const) : ('neutral' as const),
          })),
        },
        {
          title: 'Individual Financing (Revolving) — SAR equivalent, accrued to today',
          cards: [
            { label: 'Active Individual Principal', value: fmtMoney(execSummary.individualPrincipal, 'SAR'), sub: `${execSummary.individualActiveTranches} active tranche(s)` },
            { label: 'Net Accrued Profit (Unpaid)', value: fmtMoney(execSummary.individualNetProfit, 'SAR'), sub: 'Actual/365, less profit repaid', tone: execSummary.individualNetProfit > 0 ? 'bad' : 'neutral' },
            { label: 'Total Individual Exposure', value: fmtMoney(execSummary.individualPrincipal + execSummary.individualNetProfit, 'SAR'), sub: 'Principal + net profit' },
            { label: 'Individual Financiers', value: String(execSummary.individualFinanciers) },
          ],
        },
      ],
      totals: [
        ['Items', String(visible.length)],
        ['Total', sumByCurrency(visible.map((p) => ({ amount: p.total_amount, currency: p.currency })))],
        ['Paid', sumByCurrency(visible.map((p) => ({ amount: p.paid_amount, currency: p.currency })))],
        ['Outstanding', sumByCurrency(visible.map((p) => ({ amount: Math.max(0, p.total_amount - p.paid_amount), currency: p.currency })))],
        ['Outstanding (SAR equiv.)', fmtMoney(visible.reduce((s2, p) => s2 + toSAR(Math.max(0, p.total_amount - p.paid_amount), p.currency), 0), 'SAR')],
      ],
    });
    if (!ok) notify('Pop-up blocked. Please allow pop-ups for this site to export PDF.', 'error');
  };

  const addPayee = async (name: string): Promise<string | null> => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const existing = payees.find((p) => p.name.toLowerCase() === trimmed.toLowerCase());
    if (existing) return existing.id;
    const { data, error } = await supabase
      .from('payees')
      .insert({ company_id: companyId, name: trimmed })
      .select('*')
      .single();
    if (error) {
      notify(`Could not add payee: ${error.message}`, 'error');
      return null;
    }
    await reload();
    notify(`Payee "${trimmed}" added.`);
    return str((data as Row).id);
  };

  const deletePayee = async (id: string) => {
    if (usedPayeeIds.has(id)) {
      notify('This payee is linked to payables and cannot be deleted.', 'error');
      return;
    }
    if (!window.confirm(`Delete payee "${payeeName.get(id) ?? ''}"?`)) return;
    const { error } = await supabase.from('payees').delete().eq('id', id);
    if (error) {
      notify(`Could not delete payee: ${error.message}`, 'error');
      return;
    }
    if (payeeId === id) setPayeeId('');
    await reload();
    notify('Payee deleted.');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const total = round2(num(amount));
    if (!payeeId) {
      notify('Please select or add a payee.', 'error');
      return;
    }
    if (!dueDate) {
      notify('Please choose a due date.', 'error');
      return;
    }
    if (total <= 0) {
      notify('Amount must be greater than zero.', 'error');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('payables').insert({
      company_id: companyId,
      payee_id: payeeId,
      category_id: categoryId || null,
      due_date: dueDate,
      total_amount: total,
      paid_amount: 0,
      currency,
      description: description.trim(),
      status: 'Unpaid',
      is_recurring: isRecurring,
      recurring_interval: isRecurring ? recurInterval : null,
      created_by: userId,
    });
    setSaving(false);
    if (error) {
      notify(`Could not save payable: ${error.message}`, 'error');
      return;
    }
    setAmount('');
    setDescription('');
    setIsRecurring(false);
    payableDraft.clear();
    await reload();
    notify('Payable added.');
  };

  const deletePayable = async (p: Payable) => {
    if (p.drawdown_id) {
      notify('Bank repayments are managed from their facility drawdown. Delete the drawdown instead.', 'error');
      return;
    }
    if (!window.confirm('Delete this payable? This cannot be undone.')) return;
    const { error } = await supabase.from('payables').delete().eq('id', p.id);
    if (error) {
      notify(`Could not delete payable: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Payable deleted.');
  };

  return (
    <div className="space-y-6">
      {canWrite && (
        <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className={`flex items-center justify-between gap-2 ${newPayableOpen ? 'mb-4' : ''}`}>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
              <Plus className="h-4 w-4 text-emerald-600" /> New Payable
              <DraftControls
                dirty={payableDraft.dirty}
                onDiscard={() => {
                  resetPayableForm();
                  payableDraft.clear();
                }}
              />
            </h2>
            <SectionToggle open={newPayableOpen} onToggle={toggleNewPayableOpen} label="New Payable" />
          </div>
          {newPayableOpen && (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className={labelCls}>Payee</label>
                  <PayeeCombobox
                    payees={payees}
                    value={payeeId}
                    onChange={setPayeeId}
                    usedPayeeIds={usedPayeeIds}
                    onAdd={addPayee}
                    onDelete={deletePayee}
                  />
                </div>
                <div>
                  <label className={labelCls}>Category</label>
                  <div className="flex gap-2">
                    <select className={inputCls} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                      <option value="">— None —</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button type="button" className={`${btnSecondary} px-3`} onClick={() => setShowCategories(true)} title="Manage categories">
                      <Tags className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Due Date</label>
                  <input type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
                </div>
                <div>
                  <label className={labelCls}>Amount</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={inputCls}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      required
                    />
                    <select className={`${inputCls} w-24 shrink-0`} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                      {CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className={labelCls}>Description / Statement</label>
                  <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Office rent — January" />
                </div>
                <div className="flex items-end gap-3">
                  <label className="flex h-[38px] cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-emerald-600"
                      checked={isRecurring}
                      onChange={(e) => setIsRecurring(e.target.checked)}
                    />
                    Recurring
                  </label>
                  {isRecurring && (
                    <select className={inputCls} value={recurInterval} onChange={(e) => setRecurInterval(e.target.value as RecurringInterval)}>
                      {INTERVALS.map((i) => (
                        <option key={i} value={i}>
                          {i}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="flex items-end">
                  <button type="submit" className={`${btnPrimary} w-full`} disabled={saving}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Add Payable
                  </button>
                </div>
              </div>
            </>
          )}
        </form>
      )}

      <ObligationsLadder buckets={buckets} activeKey={activeBucket} onSelect={selectBucket} />
      <CategoryConcentrationStrip
        payables={payables}
        categoryName={categoryName}
        partyName={partyName}
        activeCategory={activeCategory}
        onCategory={(name) => payFilters.setCol('category', name ? { kind: 'set', values: [name] } : undefined)}
      />

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <Wallet className="h-4 w-4 text-emerald-600" /> All Payments &amp; Bank Repayments ({visible.length})
          </h2>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            {canWrite && syncCount > 0 && (
              <button type="button" className={btnSecondary} onClick={() => void syncBankRepayments()} disabled={syncing}>
                {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Sync bank repayments ({syncCount})
              </button>
            )}
            <ViewModeToggle mode={viewMode} onChange={setViewMode} />
            <ExportButtons onExcel={onExcel} onPdf={onPdf} count={visible.length} />
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className={`${inputCls} pl-8`} placeholder="Search reference, payee, amount, date, description…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" className="h-5 w-5 accent-emerald-600 sm:h-4 sm:w-4" checked={hidePaid} onChange={(e) => setHidePaid(e.target.checked)} />
              <Filter className="h-3.5 w-3.5" /> Hide Paid Items (Unpaid/Partial Only)
            </label>
          </div>
        </div>
        <FilterChipsBar cols={payCols} filters={payFilters} extras={searchChip} onClearAll={clearAll} />
        <MobileFilterBar cols={payCols} rows={baseRows} filters={payFilters} />
        {viewMode === 'executive' ? (
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <FilterTh label="Payee / Lender" col={pc.party} rows={baseRows} filters={payFilters} />
                  <FilterTh label="Due Date" col={pc.due} rows={baseRows} filters={payFilters} />
                  <FilterTh label="Countdown" col={pc.countdown} rows={baseRows} filters={payFilters} />
                  <FilterTh label="Outstanding Amount" col={pc.outstanding} rows={baseRows} filters={payFilters} align="right" />
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.length === 0 ? (
                  <EmptyRow colSpan={5} text="No obligations to display." />
                ) : (
                  visible.map((p) => {
                    const outstanding = Math.max(0, p.total_amount - p.paid_amount);
                    const open = expandedIds.has(p.id);
                    const bank = isBankRow(p);
                    return (
                      <Fragment key={p.id}>
                        <tr
                          className={`cursor-pointer transition-colors ${open ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}`}
                          onClick={() => toggleExpanded(p.id)}
                          aria-expanded={open}
                        >
                          <td className="px-5 py-4">
                            <div className="flex flex-col items-start gap-1">
                              {bank ? (
                                <BankBadge name={partyName(p)} logoUrl={partyLogo(p)} size="sm" nameClassName="font-semibold text-slate-800" />
                              ) : (
                                <span className="font-semibold text-slate-800">{partyName(p)}</span>
                              )}
                              <span
                                className={`inline-flex items-center gap-0.5 rounded px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide ${
                                  p.is_bank_repayment ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {p.is_bank_repayment ? <Landmark className="h-2.5 w-2.5" /> : <Wallet className="h-2.5 w-2.5" />}
                                {p.is_bank_repayment ? 'Bank' : 'Vendor'}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">{fmtDate(p.due_date)}</td>
                          <td className="px-5 py-4">
                            <CountdownBadge dueDate={p.due_date} status={p.status} />
                          </td>
                          <td className={`whitespace-nowrap px-5 py-4 text-right text-base font-bold ${outstanding > 0 ? 'text-slate-900' : 'text-emerald-700'}`}>
                            {fmtMoney(outstanding, p.currency)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {canWrite && p.status !== 'Paid' && (
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPayTarget(p);
                                  }}
                                >
                                  <Banknote className="h-3.5 w-3.5" /> Pay
                                </button>
                              )}
                              <button
                                type="button"
                                className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleExpanded(p.id);
                                }}
                                title={open ? 'Hide details' : 'Show details'}
                                aria-label={open ? 'Hide details' : 'Show details'}
                              >
                                <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-90' : ''}`} />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {open && (
                          <tr className="bg-slate-50/70">
                            <td colSpan={5} className="px-5 pb-4 pt-1">
                              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                                <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
                                  <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Category</p>
                                    <p className="mt-0.5 text-sm text-slate-700">{categoryName.get(p.category_id ?? '') ?? '—'}</p>
                                  </div>
                                  <div className="col-span-2 lg:col-span-2">
                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Description</p>
                                    <p className="mt-0.5 whitespace-pre-line break-words text-sm text-slate-700">{p.description || '—'}</p>
                                    {p.is_recurring && p.recurring_interval && (
                                      <span className="mt-1 inline-flex items-center gap-1 rounded bg-violet-50 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700">
                                        <RotateCcw className="h-3 w-3" /> {p.recurring_interval}
                                      </span>
                                    )}
                                  </div>
                                  <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total</p>
                                    <p className="mt-0.5 text-sm font-medium text-slate-800">{fmtMoney(p.total_amount, p.currency)}</p>
                                  </div>
                                  <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Paid</p>
                                    <p className="mt-0.5 text-sm text-slate-600">{fmtMoney(p.paid_amount, p.currency)}</p>
                                  </div>
                                  <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Status</p>
                                    <div className="mt-0.5">
                                      <StatusBadge status={p.status} />
                                    </div>
                                  </div>
                                </div>
                                {canWrite && (
                                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                                    <button type="button" className={btnSecondary} onClick={() => setEditTarget(p)}>
                                      <Pencil className="h-4 w-4" /> Edit
                                    </button>
                                    <button
                                      type="button"
                                      className={`${btnSecondary} text-red-600 hover:bg-red-50`}
                                      onClick={() => void deletePayable(p)}
                                      disabled={!!p.drawdown_id}
                                      title={p.drawdown_id ? 'Managed from the facility drawdown' : 'Delete'}
                                    >
                                      <Trash2 className="h-4 w-4" /> {p.drawdown_id ? 'Via drawdown' : 'Delete'}
                                    </button>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <FilterTh label="Due Date" col={pc.due} rows={baseRows} filters={payFilters} />
                  <FilterTh label="Countdown" col={pc.countdown} rows={baseRows} filters={payFilters} />
                  <FilterTh label="Type" col={pc.type} rows={baseRows} filters={payFilters} />
                  <FilterTh label="Payee / Lender" col={pc.party} rows={baseRows} filters={payFilters} />
                  <FilterTh label="Category" col={pc.category} rows={baseRows} filters={payFilters} />
                  <FilterTh label="Description" col={pc.description} rows={baseRows} filters={payFilters} />
                  <FilterTh label="Total" col={pc.total} rows={baseRows} filters={payFilters} align="right" />
                  <th className="px-4 py-3 text-right">Paid</th>
                  <FilterTh label="Outstanding" col={pc.outstanding} rows={baseRows} filters={payFilters} align="right" />
                  <FilterTh label="Status" col={pc.status} rows={baseRows} filters={payFilters} />
                  {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.length === 0 ? (
                  <EmptyRow colSpan={canWrite ? 11 : 10} text="No obligations to display." />
                ) : (
                  visible.map((p) => {
                    const outstanding = Math.max(0, p.total_amount - p.paid_amount);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 font-medium">{fmtDate(p.due_date)}</td>
                        <td className="px-4 py-3">
                          <CountdownBadge dueDate={p.due_date} status={p.status} />
                        </td>
                        <td className="px-4 py-3">
                          <TypeBadge bank={p.is_bank_repayment} />
                        </td>
                        <td className="px-4 py-3">
                          {isBankRow(p) ? <BankBadge name={partyName(p)} logoUrl={partyLogo(p)} size="sm" /> : partyName(p)}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{categoryName.get(p.category_id ?? '') ?? '—'}</td>
                        <td className="max-w-xs px-4 py-3 text-slate-600">
                          <span className="line-clamp-2">{p.description || '—'}</span>
                          {p.is_recurring && p.recurring_interval && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded bg-violet-50 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700">
                              <RotateCcw className="h-3 w-3" /> {p.recurring_interval}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{fmtMoney(p.total_amount, p.currency)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right text-slate-600">{fmtMoney(p.paid_amount, p.currency)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{fmtMoney(outstanding, p.currency)}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={p.status} />
                        </td>
                        {canWrite && (
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {p.status !== 'Paid' && (
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                  onClick={() => setPayTarget(p)}
                                >
                                  <Banknote className="h-3.5 w-3.5" /> Pay
                                </button>
                              )}
                              <button
                                type="button"
                                className="inline-flex items-center justify-center rounded-md p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600 sm:p-1.5"
                                onClick={() => setEditTarget(p)}
                                title="Edit"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                className={btnDangerGhost}
                                onClick={() => void deletePayable(p)}
                                disabled={!!p.drawdown_id}
                                title={p.drawdown_id ? 'Managed from the facility drawdown' : 'Delete'}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Mobile: payment cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {visible.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-400">No obligations to display.</p>
          ) : (
            visible.map((p) => {
              const outstanding = Math.max(0, p.total_amount - p.paid_amount);
              const category = categoryName.get(p.category_id ?? '');
              return (
                <div key={p.id} className="space-y-3 px-4 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Due</p>
                      <p className="text-sm font-bold text-slate-800">{fmtDate(p.due_date)}</p>
                    </div>
                    <CountdownBadge dueDate={p.due_date} status={p.status} />
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    {isBankRow(p) ? (
                      <BankBadge name={partyName(p)} logoUrl={partyLogo(p)} size="sm" nameClassName="text-base font-semibold text-slate-800" />
                    ) : (
                      <p className="min-w-0 break-words text-base font-semibold text-slate-800">{partyName(p)}</p>
                    )}
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <TypeBadge bank={p.is_bank_repayment} />
                    {category && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{category}</span>}
                    {p.is_recurring && p.recurring_interval && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700">
                        <RotateCcw className="h-3 w-3" /> {p.recurring_interval}
                      </span>
                    )}
                  </div>
                  {p.description && <p className="break-words text-sm text-slate-600">{p.description}</p>}
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Amount</p>
                      <p className="text-sm font-semibold text-slate-800">{fmtMoney(p.total_amount, p.currency)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Remaining</p>
                      <p className={`text-sm font-bold ${outstanding > 0 ? 'text-slate-900' : 'text-emerald-700'}`}>
                        {fmtMoney(outstanding, p.currency)}
                      </p>
                    </div>
                  </div>
                  {canWrite && (
                    <div className="flex gap-2">
                      {p.status !== 'Paid' && (
                        <button type="button" className={`${btnPrimary} min-h-[44px] flex-1`} onClick={() => setPayTarget(p)}>
                          <Banknote className="h-4 w-4" /> Pay
                        </button>
                      )}
                      <button type="button" className={`${btnSecondary} min-h-[44px] flex-1`} onClick={() => setEditTarget(p)}>
                        <Pencil className="h-4 w-4" /> Edit
                      </button>
                      <button
                        type="button"
                        className={`${btnSecondary} min-h-[44px] flex-1 text-red-600 hover:bg-red-50`}
                        onClick={() => void deletePayable(p)}
                        disabled={!!p.drawdown_id}
                        title={p.drawdown_id ? 'Managed from the facility drawdown' : 'Delete'}
                      >
                        <Trash2 className="h-4 w-4" /> {p.drawdown_id ? 'Via drawdown' : 'Delete'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {showCategories && (
        <CategoryModal
          companyId={companyId}
          categories={categories}
          usedCategoryIds={usedCategoryIds}
          canWrite={canWrite}
          onClose={() => setShowCategories(false)}
          onDeleted={(id) => {
            if (categoryId === id) setCategoryId('');
          }}
          reload={reload}
          notify={notify}
        />
      )}

      {editTarget && (
        <EditPayableModal
          payable={editTarget}
          payees={payees}
          categories={categories}
          partyLabel={partyName(editTarget)}
          onClose={() => setEditTarget(null)}
          reload={reload}
          notify={notify}
        />
      )}

      {payTarget && (
        <PaymentModal
          payable={payTarget}
          payeeLabel={partyName(payTarget)}
          drawdown={payTarget.drawdown_id ? drawdownById.get(payTarget.drawdown_id) ?? null : null}
          userId={userId}
          onClose={() => setPayTarget(null)}
          reload={reload}
          notify={notify}
        />
      )}
    </div>
  );
}

/* Searchable payee dropdown with inline add + delete for unused payees */
function PayeeCombobox({
  payees,
  value,
  onChange,
  usedPayeeIds,
  onAdd,
  onDelete,
}: {
  payees: NamedItem[];
  value: string;
  onChange: (id: string) => void;
  usedPayeeIds: Set<string>;
  onAdd: (name: string) => Promise<string | null>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);

  const selected = payees.find((p) => p.id === value) ?? null;
  const q = query.trim().toLowerCase();
  const filtered = q ? payees.filter((p) => p.name.toLowerCase().includes(q)) : payees;
  const exactMatch = payees.some((p) => p.name.toLowerCase() === q);

  const handleAdd = async () => {
    setAdding(true);
    const id = await onAdd(query);
    setAdding(false);
    if (id) {
      onChange(id);
      setQuery('');
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          className={`${inputCls} pl-8 pr-8`}
          placeholder={selected ? selected.name : 'Search or add payee…'}
          value={open ? query : selected?.name ?? ''}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (filtered.length === 1 && q) {
                onChange(filtered[0].id);
                setOpen(false);
                (e.target as HTMLInputElement).blur();
              } else if (q && !exactMatch) {
                void handleAdd();
              }
            }
            if (e.key === 'Escape') setOpen(false);
          }}
        />
        {value ? (
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onChange('')}
            title="Clear"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        )}
      </div>

      {open && (
        <div
          className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
          onMouseDown={(e) => e.preventDefault()}
        >
          {filtered.length === 0 && !q && <p className="px-3 py-2 text-sm text-slate-400">No payees yet. Type a name to add one.</p>}
          {filtered.map((p) => {
            const used = usedPayeeIds.has(p.id);
            return (
              <div
                key={p.id}
                className={`flex cursor-pointer items-center justify-between px-3 py-2.5 text-base hover:bg-emerald-50 sm:py-1.5 sm:text-sm ${
                  p.id === value ? 'bg-emerald-50 font-semibold text-emerald-700' : 'text-slate-700'
                }`}
                onClick={() => {
                  onChange(p.id);
                  setQuery('');
                  setOpen(false);
                }}
              >
                <span className="truncate">{p.name}</span>
                {!used && (
                  <button
                    type="button"
                    className={btnDangerGhost}
                    title="Delete unused payee"
                    onClick={(e) => {
                      e.stopPropagation();
                      void onDelete(p.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
          {q && !exactMatch && (
            <button
              type="button"
              className="flex w-full items-center gap-2 border-t border-slate-100 px-3 py-2 text-left text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
              onClick={() => void handleAdd()}
              disabled={adding}
            >
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Add new payee “{query.trim()}”
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* Category management modal */
function CategoryModal({
  companyId,
  categories,
  usedCategoryIds,
  canWrite,
  onClose,
  onDeleted,
  reload,
  notify,
}: {
  companyId: string;
  categories: NamedItem[];
  usedCategoryIds: Set<string>;
  canWrite: boolean;
  onClose: () => void;
  onDeleted: (id: string) => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      notify('This category already exists.', 'error');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('payment_categories').insert({ company_id: companyId, name: trimmed });
    setBusy(false);
    if (error) {
      notify(`Could not add category: ${error.message}`, 'error');
      return;
    }
    setName('');
    await reload();
    notify(`Category "${trimmed}" added.`);
  };

  const remove = async (c: NamedItem) => {
    if (usedCategoryIds.has(c.id)) {
      notify('This category is used by payables and cannot be deleted.', 'error');
      return;
    }
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    const { error } = await supabase.from('payment_categories').delete().eq('id', c.id);
    if (error) {
      notify(`Could not delete category: ${error.message}`, 'error');
      return;
    }
    onDeleted(c.id);
    await reload();
    notify('Category deleted.');
  };

  return (
    <Modal title="Payment Categories" icon={<Tags className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      {canWrite && (
        <form onSubmit={add} className="mb-4 flex gap-2">
          <input className={inputCls} placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={busy || !name.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add
          </button>
        </form>
      )}
      <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
        {categories.length === 0 && <li className="px-3 py-4 text-center text-sm text-slate-400">No categories yet.</li>}
        {categories.map((c) => {
          const used = usedCategoryIds.has(c.id);
          return (
            <li key={c.id} className="flex items-center justify-between px-3 py-2 text-sm">
              <span>{c.name}</span>
              <div className="flex items-center gap-2">
                {used && <span className="text-xs text-slate-400">in use</span>}
                {canWrite && (
                  <button
                    type="button"
                    className={btnDangerGhost}
                    disabled={used}
                    title={used ? 'Used by payables' : 'Delete'}
                    onClick={() => void remove(c)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

/* Edit an existing payable */
function EditPayableModal({
  payable,
  payees,
  categories,
  partyLabel,
  onClose,
  reload,
  notify,
}: {
  payable: Payable;
  payees: NamedItem[];
  categories: NamedItem[];
  partyLabel: string;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const bank = payable.is_bank_repayment || !!payable.drawdown_id;
  const [payeeId, setPayeeId] = useState(payable.payee_id ?? '');
  const [categoryId, setCategoryId] = useState(payable.category_id ?? '');
  const [dueDate, setDueDate] = useState(payable.due_date);
  const [total, setTotal] = useState(String(payable.total_amount));
  const [currency, setCurrency] = useState<Currency>(payable.currency);
  const [description, setDescription] = useState(payable.description);
  const [isRecurring, setIsRecurring] = useState(payable.is_recurring);
  const [interval, setIntervalValue] = useState<RecurringInterval>(payable.recurring_interval ?? 'Monthly');
  const [busy, setBusy] = useState(false);
  const [restored, setRestored] = useState(false);
  const draft = useFormDraft(
    `editPayable.${payable.id}`,
    { payeeId, categoryId, dueDate, total, currency, description, isRecurring, interval },
    (d) => {
      setPayeeId(d.payeeId);
      setCategoryId(d.categoryId);
      setDueDate(d.dueDate);
      setTotal(d.total);
      setCurrency(d.currency);
      setDescription(d.description);
      setIsRecurring(d.isRecurring);
      setIntervalValue(d.interval);
    },
    () => setRestored(true),
  );
  const cancel = () => {
    draft.clear();
    onClose();
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const t = round2(num(total));
    if (!bank) {
      if (!payeeId) {
        notify('Please select a payee.', 'error');
        return;
      }
      if (!dueDate) {
        notify('Please choose a due date.', 'error');
        return;
      }
      if (t <= 0) {
        notify('Amount must be greater than zero.', 'error');
        return;
      }
      if (t < payable.paid_amount - 0.005) {
        notify(`Total cannot be less than the amount already paid (${fmtMoney(payable.paid_amount, payable.currency)}).`, 'error');
        return;
      }
    }
    const update: Row = bank
      ? { category_id: categoryId || null, description: description.trim() }
      : {
          payee_id: payeeId,
          category_id: categoryId || null,
          due_date: dueDate,
          total_amount: t,
          currency,
          description: description.trim(),
          is_recurring: isRecurring,
          recurring_interval: isRecurring ? interval : null,
          status: computeStatus(t, payable.paid_amount),
        };
    setBusy(true);
    const { error } = await supabase.from('payables').update(update).eq('id', payable.id);
    setBusy(false);
    if (error) {
      notify(`Could not update payable: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Payable updated.');
    draft.clear();
    onClose();
  };

  return (
    <Modal title="Edit Payable" icon={<Pencil className="h-5 w-5 text-sky-600" />} onClose={cancel}>
      <form onSubmit={save} className="space-y-4">
        {restored && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
            Your unsaved changes were restored from an auto-saved draft. Save to apply them or Cancel to discard.
          </p>
        )}
        <div className="flex items-center justify-between gap-2">
          <TypeBadge bank={bank} />
          <StatusBadge status={payable.status} />
        </div>
        {bank && (
          <p className="flex items-start gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-700">
            <Landmark className="mt-0.5 h-4 w-4 shrink-0" />
            Lender, due date, amount and currency of a bank repayment are synced from its facility drawdown. Edit the drawdown to change them.
          </p>
        )}
        <div>
          <label className={labelCls}>{bank ? 'Lender' : 'Payee'}</label>
          {bank ? (
            <input className={inputCls} value={partyLabel} disabled />
          ) : (
            <select className={inputCls} value={payeeId} onChange={(e) => setPayeeId(e.target.value)} required>
              <option value="">— Select payee —</option>
              {payees.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <div>
          <label className={labelCls}>Category</label>
          <select className={inputCls} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">— None —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Due Date</label>
            <input type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} disabled={bank} required />
          </div>
          <div>
            <label className={labelCls}>Total Amount</label>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                step="0.01"
                className={inputCls}
                value={total}
                onChange={(e) => setTotal(e.target.value)}
                disabled={bank}
                required
              />
              <select className={`${inputCls} w-24 shrink-0`} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} disabled={bank}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        {payable.paid_amount > 0 && (
          <p className="text-xs text-slate-500">Already paid: {fmtMoney(payable.paid_amount, payable.currency)}</p>
        )}
        <div>
          <label className={labelCls}>Description / Statement</label>
          <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        {!bank && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" className="h-5 w-5 accent-emerald-600 sm:h-4 sm:w-4" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} />
              Recurring
            </label>
            {isRecurring && (
              <select className={`${inputCls} sm:w-40`} value={interval} onChange={(e) => setIntervalValue(e.target.value as RecurringInterval)}>
                {INTERVALS.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={cancel}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Save Changes
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* Lump-sum payment confirmation (auto-generates the next recurring payable and syncs bank drawdowns) */
function PaymentModal({
  payable,
  payeeLabel,
  drawdown,
  userId,
  onClose,
  reload,
  notify,
}: {
  payable: Payable;
  payeeLabel: string;
  drawdown: Drawdown | null;
  userId: string;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const outstanding = round2(Math.max(0, payable.total_amount - payable.paid_amount));
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    const { error } = await supabase
      .from('payables')
      .update({ paid_amount: payable.total_amount, status: 'Paid' })
      .eq('id', payable.id);
    if (error) {
      setBusy(false);
      notify(`Payment failed: ${error.message}`, 'error');
      return;
    }

    let message = 'Payment recorded — item marked as Paid.';
    let failed = false;

    // Bank repayment: settle the linked drawdown and release its principal back to the facility.
    if (payable.drawdown_id) {
      const repaymentAmount = drawdown ? drawdown.repayment_amount : payable.total_amount;
      const { error: ddErr } = await supabase
        .from('facility_drawdowns')
        .update({ repaid_amount: repaymentAmount, is_repaid: true })
        .eq('id', payable.drawdown_id);
      if (ddErr) {
        failed = true;
        notify(`Paid, but the linked drawdown could not be updated: ${ddErr.message}`, 'error');
      } else {
        message += ' Linked drawdown settled and principal released to the facility limit.';
      }
    }

    // Recurring operational payable: schedule the next one.
    if (!failed && payable.is_recurring && payable.recurring_interval && !payable.is_bank_repayment) {
      const nextDue = addMonths(payable.due_date, INTERVAL_MONTHS[payable.recurring_interval]);
      const { error: recErr } = await supabase.from('payables').insert({
        company_id: payable.company_id,
        payee_id: payable.payee_id,
        category_id: payable.category_id,
        due_date: nextDue,
        total_amount: payable.total_amount,
        paid_amount: 0,
        currency: payable.currency,
        description: payable.description,
        status: 'Unpaid',
        is_recurring: true,
        recurring_interval: payable.recurring_interval,
        created_by: userId,
        is_bank_repayment: false,
      });
      if (recErr) {
        failed = true;
        notify(`Paid, but the next recurring payable could not be created: ${recErr.message}`, 'error');
      } else {
        message += ` Next ${payable.recurring_interval.toLowerCase()} payable scheduled for ${fmtDate(nextDue)}.`;
      }
    }

    setBusy(false);
    await reload();
    if (!failed) notify(message);
    onClose();
  };

  return (
    <Modal title="Confirm Payment" icon={<CircleDollarSign className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <TypeBadge bank={payable.is_bank_repayment} />
          <StatusBadge status={payable.status} />
        </div>
        <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">{payable.is_bank_repayment ? 'Lender' : 'Payee'}</span>
            <span className="font-semibold">{payeeLabel}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Due Date</span>
            <span>{fmtDate(payable.due_date)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Total</span>
            <span>{fmtMoney(payable.total_amount, payable.currency)}</span>
          </div>
          {payable.paid_amount > 0 && (
            <div className="mt-1 flex justify-between">
              <span className="text-slate-500">Already Paid</span>
              <span>{fmtMoney(payable.paid_amount, payable.currency)}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2">
            <span className="font-semibold text-slate-600">Amount to pay now</span>
            <span className="font-bold text-slate-800">{fmtMoney(outstanding, payable.currency)}</span>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          This settles the full outstanding balance as a single lump-sum payment and marks the item as <strong>Paid</strong>.
        </p>

        {payable.is_bank_repayment && (
          <p className="flex items-start gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-700">
            <Landmark className="mt-0.5 h-4 w-4 shrink-0" />
            The linked facility drawdown will be marked as repaid and its principal released back to the lender&apos;s available limit.
          </p>
        )}
        {payable.is_recurring && payable.recurring_interval && !payable.is_bank_repayment && (
          <p className="flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-700">
            <RotateCcw className="h-4 w-4" />
            Recurring ({payable.recurring_interval}): the next payable will be created automatically.
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={btnPrimary} disabled={busy} onClick={() => void confirm()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Pay {fmtMoney(outstanding, payable.currency)}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Tab 2 — Credit Facilities & Drawdowns                               */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Executive treasury tools (Credit Facilities tab)                    */
/* ------------------------------------------------------------------ */

/** Profit rate of a drawdown: stored rate, else implied annual rate (360-day basis). */
const drawdownRate = (d: Drawdown): number | null =>
  d.profit_rate ?? impliedRate(d.principal_amount, d.repayment_amount, d.duration_days ?? daysBetween(d.grant_date, d.repayment_date));

/** Principal-weighted historical average profit rate of a facility (null if it has no rated drawdowns). */
const facilityAvgRate = (facilityId: string, drawdowns: Drawdown[]): number | null => {
  let w = 0;
  let x = 0;
  for (const d of drawdowns) {
    if (d.facility_id !== facilityId) continue;
    const r = drawdownRate(d);
    if (r === null || d.principal_amount <= 0) continue;
    x += r * d.principal_amount;
    w += d.principal_amount;
  }
  return w > 0 ? x / w : null;
};

/* Bank reference stored as a prefix inside drawdown notes: "[Bank Ref: ABC-123] free text" */
const BANK_REF_RE = /^\s*\[Bank Ref:\s*([^\]]*)\]\s*/i;
const parseDrawdownNotes = (notes: string): { ref: string; text: string } => {
  const m = notes.match(BANK_REF_RE);
  return m ? { ref: m[1].trim(), text: notes.slice(m[0].length).trim() } : { ref: '', text: notes.trim() };
};

function BankRefBadge({ refNo }: { refNo: string }) {
  if (!refNo) return null;
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700" title="Bank Reference #">
      <Hash className="h-3 w-3 shrink-0" />
      <span className="truncate">{refNo}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Vendor transfers funded from a drawdown                              */
/* ------------------------------------------------------------------ */

/** Bank reference of a drawdown: the dedicated column first, else the legacy "[Bank Ref: X]" notes prefix. */
const drawdownBankRef = (d: Drawdown): string => d.bank_reference_no || parseDrawdownNotes(d.notes).ref;
/** Drawdown notes without the legacy bank-ref prefix. */
const drawdownNoteText = (d: Drawdown): string => parseDrawdownNotes(d.notes).text;

/**
 * Optional audit log of payments applied to payables by vendor transfers.
 * Column names are kept in one place so they can be matched to the real
 * payable_transactions table. If the table does not exist the log is skipped
 * silently; the payable itself (paid_amount / status) is always updated.
 */
const PAYABLE_TX_TABLE = 'payable_transactions';
const buildPayableTx = (p: {
  payable_id: string;
  company_id: string;
  amount: number;
  date: string;
  reference: string;
  notes: string;
  userId: string;
}): Row => ({
  payable_id: p.payable_id,
  company_id: p.company_id,
  amount: p.amount,
  transaction_date: p.date,
  reference_no: p.reference || null,
  notes: p.notes,
  created_by: p.userId,
});
const isMissingTableError = (e: { message?: string; code?: string } | null): boolean =>
  !!e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|schema cache/i.test(e.message ?? ''));

interface TransferDraft {
  key: string;
  id: string | null;
  vendor_id: string | null;
  vendor_name: string;
  transfer_reference_no: string;
  transfer_amount: string;
  transfer_date: string;
  payable_id: string | null;
  notes: string;
}

let transferDraftSeq = 0;
const newDraftKey = () => `vt-${Date.now().toString(36)}-${(transferDraftSeq++).toString(36)}`;
const draftFromTransfer = (t: VendorTransfer): TransferDraft => ({
  key: newDraftKey(),
  id: t.id,
  vendor_id: t.vendor_id,
  vendor_name: t.vendor_name,
  transfer_reference_no: t.transfer_reference_no,
  transfer_amount: String(t.transfer_amount),
  transfer_date: t.transfer_date ?? '',
  payable_id: t.payable_id,
  notes: t.notes,
});
const isBlankDraft = (d: TransferDraft): boolean =>
  !d.vendor_name.trim() && !d.transfer_reference_no.trim() && num(d.transfer_amount) <= 0 && !d.payable_id;
const sumDrafts = (drafts: TransferDraft[]): number => round2(drafts.reduce((s, d) => s + Math.max(0, num(d.transfer_amount)), 0));

/** Amount applied to each payable by a set of transfers. */
const appliedByPayable = (rows: { payable_id: string | null; amount: number }[]): Map<string, number> => {
  const m = new Map<string, number>();
  for (const r of rows) if (r.payable_id && r.amount > 0) m.set(r.payable_id, round2((m.get(r.payable_id) ?? 0) + r.amount));
  return m;
};

/** Returns an error message, or null when the drafts can be saved. */
function validateTransferDrafts(drafts: TransferDraft[], existing: VendorTransfer[], payables: Payable[], currency: Currency | undefined): string | null {
  const rows = drafts.filter((d) => !isBlankDraft(d));
  for (const [i, d] of rows.entries()) {
    if (!d.vendor_name.trim()) return `Vendor transfer #${i + 1}: vendor name is required.`;
    if (!(num(d.transfer_amount) > 0)) return `Vendor transfer #${i + 1}: amount must be greater than zero.`;
  }
  const before = appliedByPayable(existing.map((t) => ({ payable_id: t.payable_id, amount: t.transfer_amount })));
  const after = appliedByPayable(rows.map((d) => ({ payable_id: d.payable_id, amount: round2(num(d.transfer_amount)) })));
  for (const [pid, amt] of after) {
    const p = payables.find((x) => x.id === pid);
    if (!p) continue;
    const delta = round2(amt - (before.get(pid) ?? 0));
    const outstanding = round2(p.total_amount - p.paid_amount);
    if (delta > outstanding + 0.005) {
      return `Transfers linked to "${p.description || 'payable'}" (${fmtMoney(amt, currency ?? p.currency)}) exceed its outstanding balance (${fmtMoney(
        outstanding + (before.get(pid) ?? 0),
        p.currency,
      )}).`;
    }
  }
  return null;
}

/**
 * Applies the change in linked-transfer amounts to payables (paid_amount + status)
 * and writes an optional audit row to payable_transactions. Returns warnings.
 */
async function applyTransferPayments(opts: {
  before: { payable_id: string | null; amount: number }[];
  after: { payable_id: string | null; amount: number; date: string; reference: string }[];
  payables: Payable[];
  userId: string;
  note: string;
}): Promise<string[]> {
  const warnings: string[] = [];
  const before = appliedByPayable(opts.before);
  const after = appliedByPayable(opts.after);
  const ids = new Set([...before.keys(), ...after.keys()]);
  let logMissing = false;
  for (const pid of ids) {
    const delta = round2((after.get(pid) ?? 0) - (before.get(pid) ?? 0));
    if (Math.abs(delta) < 0.005) continue;
    const p = opts.payables.find((x) => x.id === pid);
    if (!p) {
      warnings.push('A linked payable no longer exists; its payment was not updated.');
      continue;
    }
    const newPaid = round2(Math.min(p.total_amount, Math.max(0, p.paid_amount + delta)));
    const { error } = await supabase.from('payables').update({ paid_amount: newPaid, status: computeStatus(p.total_amount, newPaid) }).eq('id', pid);
    if (error) {
      warnings.push(`Could not update payable "${p.description || pid}": ${error.message}`);
      continue;
    }
    if (logMissing) continue;
    const src = opts.after.find((a) => a.payable_id === pid);
    const { error: txErr } = await supabase.from(PAYABLE_TX_TABLE).insert(
      buildPayableTx({
        payable_id: pid,
        company_id: p.company_id,
        amount: delta,
        date: src?.date || todayISO(),
        reference: src?.reference ?? '',
        notes: delta < 0 ? `Reversal: ${opts.note}` : opts.note,
        userId: opts.userId,
      }),
    );
    if (txErr) {
      if (isMissingTableError(txErr)) logMissing = true;
      else warnings.push(`Payment applied, but the transaction log could not be written: ${txErr.message}`);
    }
  }
  return warnings;
}

/** Saves the transfer rows of one drawdown (insert / update / delete) and settles linked payables. */
async function syncVendorTransfers(opts: {
  drawdownId: string;
  companyId: string;
  drafts: TransferDraft[];
  existing: VendorTransfer[];
  payables: Payable[];
  payees: NamedItem[];
  userId: string;
  defaultDate: string;
  bankRef: string;
}): Promise<string[]> {
  const rows = opts.drafts.filter((d) => !isBlankDraft(d));
  const keep = new Set(rows.map((d) => d.id).filter((x): x is string => !!x));
  const removed = opts.existing.filter((t) => !keep.has(t.id));
  if (removed.length) {
    const { error } = await supabase.from('drawdown_vendor_transfers').delete().in('id', removed.map((t) => t.id));
    if (error) throw error;
  }
  const payeeByName = new Map(opts.payees.map((p) => [p.name.trim().toLowerCase(), p.id]));
  const payloadOf = (d: TransferDraft): Row => ({
    drawdown_id: opts.drawdownId,
    company_id: opts.companyId,
    vendor_id: d.vendor_id ?? payeeByName.get(d.vendor_name.trim().toLowerCase()) ?? null,
    vendor_name: d.vendor_name.trim(),
    payable_id: d.payable_id,
    transfer_reference_no: d.transfer_reference_no.trim() || null,
    transfer_amount: round2(num(d.transfer_amount)),
    transfer_date: d.transfer_date || null,
    notes: d.notes.trim() || null,
  });
  for (const d of rows.filter((x) => x.id)) {
    const { error } = await supabase.from('drawdown_vendor_transfers').update(payloadOf(d)).eq('id', d.id as string);
    if (error) throw error;
  }
  const inserts = rows.filter((x) => !x.id).map(payloadOf);
  if (inserts.length) {
    const { error } = await supabase.from('drawdown_vendor_transfers').insert(inserts);
    if (error) throw error;
  }
  return applyTransferPayments({
    before: opts.existing.map((t) => ({ payable_id: t.payable_id, amount: t.transfer_amount })),
    after: rows.map((d) => ({
      payable_id: d.payable_id,
      amount: round2(num(d.transfer_amount)),
      date: d.transfer_date || opts.defaultDate,
      reference: d.transfer_reference_no.trim(),
    })),
    payables: opts.payables,
    userId: opts.userId,
    note: `Vendor transfer funded by bank drawdown${opts.bankRef ? ` (Bank Ref: ${opts.bankRef})` : ''}`,
  });
}

/** Editable list of vendor transfers inside the drawdown form / edit modal. */
function VendorTransfersEditor({
  drafts,
  setDrafts,
  principal,
  currency,
  payees,
  payables,
  existing,
  defaultDate,
}: {
  drafts: TransferDraft[];
  setDrafts: (fn: (prev: TransferDraft[]) => TransferDraft[]) => void;
  principal: number;
  currency: Currency | undefined;
  payees: NamedItem[];
  payables: Payable[];
  existing: VendorTransfer[];
  defaultDate: string;
}) {
  const listId = useId();
  const total = sumDrafts(drafts);
  const unallocated = round2(principal - total);
  const over = principal > 0 && total > principal + 0.005;
  const pct = principal > 0 ? Math.min(100, (total / principal) * 100) : 0;
  const alreadyApplied = useMemo(
    () => appliedByPayable(existing.map((t) => ({ payable_id: t.payable_id, amount: t.transfer_amount }))),
    [existing],
  );
  const payeeByName = useMemo(() => new Map(payees.map((p) => [p.name.trim().toLowerCase(), p])), [payees]);

  const patch = (key: string, fn: (d: TransferDraft) => TransferDraft) => setDrafts((prev) => prev.map((d) => (d.key === key ? fn(d) : d)));
  const add = () =>
    setDrafts((prev) => [
      ...prev,
      {
        key: newDraftKey(),
        id: null,
        vendor_id: null,
        vendor_name: '',
        transfer_reference_no: '',
        transfer_amount: String(Math.max(0, round2(principal - sumDrafts(prev)))),
        transfer_date: defaultDate,
        payable_id: null,
        notes: '',
      },
    ]);
  const outstandingOf = (p: Payable) => round2(p.total_amount - p.paid_amount + (alreadyApplied.get(p.id) ?? 0));

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
          <Users className="h-4 w-4 text-emerald-600" /> Vendor Transfers (funded from this drawdown)
          {drafts.length > 0 && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] text-slate-600">{drafts.length}</span>}
        </p>
        <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={add}>
          <Plus className="h-3.5 w-3.5" /> Add Vendor Transfer
        </button>
      </div>
      <datalist id={listId}>
        {payees.map((p) => (
          <option key={p.id} value={p.name} />
        ))}
      </datalist>

      {drafts.length === 0 ? (
        <p className="py-2 text-xs text-slate-400">No vendor transfers. Use “Add Vendor Transfer” to record where this financing was paid out.</p>
      ) : (
        <div className="space-y-2">
          {drafts.map((d, i) => {
            const options = payables.filter(
              (p) =>
                !p.is_bank_repayment &&
                !!d.vendor_id &&
                p.payee_id === d.vendor_id &&
                (!currency || p.currency === currency) &&
                (p.id === d.payable_id || outstandingOf(p) > 0.005),
            );
            const linked = d.payable_id ? payables.find((p) => p.id === d.payable_id) : undefined;
            return (
              <div
                key={d.key}
                className="grid grid-cols-1 items-end gap-2 rounded-lg border border-slate-200 bg-white p-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1.1fr)_minmax(0,2fr)_auto]"
              >
                <div>
                  <label className={labelCls}>#{i + 1} Vendor</label>
                  <input
                    className={inputCls}
                    list={listId}
                    value={d.vendor_name}
                    placeholder="Search or type a new vendor"
                    onChange={(e) => {
                      const v = e.target.value;
                      const match = payeeByName.get(v.trim().toLowerCase());
                      patch(d.key, (x) => {
                        const vendorId = match?.id ?? null;
                        const keepPayable = x.payable_id && vendorId && payables.find((p) => p.id === x.payable_id)?.payee_id === vendorId;
                        return { ...x, vendor_name: v, vendor_id: vendorId, payable_id: keepPayable ? x.payable_id : null };
                      });
                    }}
                  />
                  {d.vendor_name.trim() && !d.vendor_id && <p className="mt-0.5 text-[11px] text-sky-700">New vendor name (not in the payees list)</p>}
                </div>
                <div>
                  <label className={labelCls}>Transfer Ref #</label>
                  <input
                    className={inputCls}
                    value={d.transfer_reference_no}
                    placeholder="e.g. SWIFT / TRF no."
                    onChange={(e) => patch(d.key, (x) => ({ ...x, transfer_reference_no: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={labelCls}>Amount{currency ? ` (${currency})` : ''}</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className={inputCls}
                    value={d.transfer_amount}
                    onChange={(e) => patch(d.key, (x) => ({ ...x, transfer_amount: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={labelCls}>Transfer Date</label>
                  <input type="date" className={inputCls} value={d.transfer_date} onChange={(e) => patch(d.key, (x) => ({ ...x, transfer_date: e.target.value }))} />
                </div>
                <div>
                  <label className={labelCls}>Link to Payable (optional)</label>
                  <select
                    className={inputCls}
                    value={d.payable_id ?? ''}
                    disabled={!d.vendor_id}
                    onChange={(e) => {
                      const pid = e.target.value || null;
                      const p = pid ? payables.find((x) => x.id === pid) : undefined;
                      patch(d.key, (x) => ({
                        ...x,
                        payable_id: pid,
                        transfer_amount: p && num(x.transfer_amount) <= 0 ? String(outstandingOf(p)) : x.transfer_amount,
                      }));
                    }}
                  >
                    <option value="">{d.vendor_id ? (options.length ? '— Not linked —' : '— No open payables —') : '— Select a listed vendor —'}</option>
                    {options.map((p) => (
                      <option key={p.id} value={p.id}>
                        {fmtDate(p.due_date)} · {p.description || 'Payable'} · due {fmtMoney(outstandingOf(p), p.currency)}
                      </option>
                    ))}
                  </select>
                  {linked && <p className="mt-0.5 text-[11px] text-emerald-700">Will be recorded as a payment on this payable when saved.</p>}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    className={btnDangerGhost}
                    title="Remove this transfer"
                    onClick={() => setDrafts((prev) => prev.filter((x) => x.key !== d.key))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div
        className={`mt-2 rounded-lg border px-3 py-2 text-xs ${
          over ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-100 bg-emerald-50/70 text-emerald-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold">
            Transferred to vendors: {fmtMoney(total, currency)} / {fmtMoney(principal, currency)}
          </span>
          <span>
            {over ? (
              <span className="inline-flex items-center gap-1 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5" /> Exceeds the financing by {fmtMoney(-unallocated, currency)}
              </span>
            ) : (
              <>Unallocated: {fmtMoney(unallocated, currency)}</>
            )}
          </span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
          <div className={`h-full rounded-full ${over ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

/** First vendor + "+N transfers" chip; the chip opens the full list. */
function VendorTransferCell({ transfers, onOpen }: { transfers: VendorTransfer[]; onOpen: () => void }) {
  if (transfers.length === 0) return <span className="text-slate-300">—</span>;
  const first = transfers[0];
  return (
    <div className="max-w-[200px]">
      <p className="truncate font-medium text-slate-700" title={first.vendor_name}>
        {first.vendor_name}
      </p>
      <div className="mt-0.5 flex flex-wrap items-center gap-1">
        {first.transfer_reference_no && <span className="truncate text-[11px] text-slate-500">#{first.transfer_reference_no}</span>}
        {transfers.length > 1 ? (
          <button
            type="button"
            onClick={onOpen}
            className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-200"
            title="Show all vendor transfers"
          >
            +{transfers.length - 1} {transfers.length - 1 === 1 ? 'transfer' : 'transfers'}
          </button>
        ) : (
          <button type="button" onClick={onOpen} className="text-[11px] font-semibold text-emerald-700 hover:underline" title="Show transfer details">
            details
          </button>
        )}
      </div>
    </div>
  );
}

function VendorTransfersModal({
  drawdown,
  lender,
  currency,
  transfers,
  payables,
  onClose,
}: {
  drawdown: Drawdown;
  lender: string;
  currency: Currency | undefined;
  transfers: VendorTransfer[];
  payables: Payable[];
  onClose: () => void;
}) {
  const total = round2(transfers.reduce((s, t) => s + t.transfer_amount, 0));
  const ref = drawdownBankRef(drawdown);
  return (
    <Modal title="Vendor Transfers" icon={<Users className="h-5 w-5 text-emerald-600" />} onClose={onClose} wide>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span className="font-semibold text-slate-800">{lender}</span>
          <span>· {fmtDate(drawdown.grant_date)}</span>
          {ref && <BankRefBadge refNo={ref} />}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2">Vendor</th>
                <th className="px-3 py-2">Transfer Ref #</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2 text-right">Amount</th>
                <th className="px-3 py-2">Linked Payable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transfers.map((t) => {
                const p = t.payable_id ? payables.find((x) => x.id === t.payable_id) : undefined;
                return (
                  <tr key={t.id}>
                    <td className="px-3 py-2 font-medium text-slate-800">
                      {t.vendor_name}
                      {t.notes && <p className="text-xs font-normal text-slate-400">{t.notes}</p>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{t.transfer_reference_no || '—'}</td>
                    <td className="whitespace-nowrap px-3 py-2">{t.transfer_date ? fmtDate(t.transfer_date) : '—'}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">{fmtMoney(t.transfer_amount, currency)}</td>
                    <td className="px-3 py-2 text-xs">
                      {p ? (
                        <>
                          {p.description || 'Payable'} · {fmtDate(p.due_date)}
                          <span className="ml-1">
                            <StatusBadge status={p.status} />
                          </span>
                        </>
                      ) : t.payable_id ? (
                        'Linked payable'
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className={`text-sm font-semibold ${total > drawdown.principal_amount + 0.005 ? 'text-red-600' : 'text-slate-700'}`}>
          Total transferred: {fmtMoney(total, currency)} / {fmtMoney(drawdown.principal_amount, currency)}
        </p>
      </div>
    </Modal>
  );
}

/** 4-bucket debt maturity ladder for active (unpaid) drawdowns, in SAR equivalent. */
function MaturityLadder({ drawdowns, facilityById }: { drawdowns: Drawdown[]; facilityById: Map<string, Facility> }) {
  const buckets = useMemo(() => {
    const defs = [
      { key: '0-7', label: '0–7 Days', sub: 'incl. overdue', cls: 'bg-red-500', text: 'text-red-700', box: 'border-red-200 bg-red-50' },
      { key: '8-30', label: '8–30 Days', sub: '', cls: 'bg-amber-500', text: 'text-amber-700', box: 'border-amber-200 bg-amber-50' },
      { key: '31-90', label: '31–90 Days', sub: '', cls: 'bg-sky-500', text: 'text-sky-700', box: 'border-sky-200 bg-sky-50' },
      { key: '90+', label: '90+ Days', sub: '', cls: 'bg-emerald-500', text: 'text-emerald-700', box: 'border-emerald-200 bg-emerald-50' },
    ].map((b) => ({ ...b, amount: 0, count: 0, overdue: 0 }));
    const today = todayISO();
    for (const d of drawdowns) {
      const rem = drawdownRemaining(d);
      if (rem <= 0.005) continue;
      const days = daysBetween(today, d.repayment_date);
      const idx = days <= 7 ? 0 : days <= 30 ? 1 : days <= 90 ? 2 : 3;
      const b = defs[idx];
      b.amount += toSAR(rem, facilityById.get(d.facility_id)?.currency ?? 'SAR');
      b.count += 1;
      if (days < 0) b.overdue += 1;
    }
    return defs;
  }, [drawdowns, facilityById]);
  const [ladderOpen, toggleLadderOpen] = useSectionOpen('debtMaturityLadder');
  const total = buckets.reduce((s, b) => s + b.amount, 0);
  const count = buckets.reduce((s, b) => s + b.count, 0);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className={`flex flex-wrap items-center justify-between gap-2 ${ladderOpen ? 'mb-3' : ''}`}>
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <Layers className="h-4 w-4 text-emerald-600" /> Debt Maturity Ladder
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-slate-500">
            {count} active drawdown{count === 1 ? '' : 's'} · {fmtMoney(total, 'SAR')} outstanding (SAR equiv.)
          </p>
          <SectionToggle open={ladderOpen} onToggle={toggleLadderOpen} label="Debt Maturity Ladder" />
        </div>
      </div>
      {ladderOpen && (
        <>
          {count === 0 ? (
            <p className="rounded-lg bg-slate-50 px-3 py-6 text-center text-sm text-slate-400">No active bank drawdowns.</p>
          ) : (
            <>
              <div className="mb-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                {buckets.map((b) =>
                  b.amount > 0 ? (
                    <div
                      key={b.key}
                      className={`h-full ${b.cls}`}
                      style={{ width: `${(b.amount / total) * 100}%` }}
                      title={`${b.label}: ${fmtMoney(b.amount, 'SAR')}`}
                    />
                  ) : null,
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {buckets.map((b) => (
                  <div key={b.key} className={`rounded-xl border p-3 ${b.box}`}>
                    <p className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide ${b.text}`}>
                      <span className={`h-2 w-2 rounded-full ${b.cls}`} /> {b.label}
                    </p>
                    <p className="mt-1 break-words text-base font-bold text-slate-800 sm:text-lg">{fmtMoney(b.amount, 'SAR')}</p>
                    <p className="text-xs text-slate-600">
                      {b.count} drawdown{b.count === 1 ? '' : 's'} · {total > 0 ? ((b.amount / total) * 100).toFixed(0) : 0}%
                      {b.overdue > 0 && <span className="font-semibold text-red-600"> · {b.overdue} overdue</span>}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

/** Ranks facilities with enough headroom by estimated financing cost for a planned drawdown. */
function CostAdvisor({
  facilities,
  drawdowns,
  utilizedByFacility,
}: {
  facilities: Facility[];
  drawdowns: Drawdown[];
  utilizedByFacility: Map<string, number>;
}) {
  const [amount, setAmount] = useState('');
  const [days, setDays] = useState('90');
  const [fallbackRate, setFallbackRate] = useState('');

  const amt = round2(num(amount));
  const d = Math.max(0, Math.round(num(days)));

  const result = useMemo(() => {
    const rows = facilities.map((f) => {
      const availableSAR = toSAR(effectiveAvailable(f, utilizedByFacility.get(f.id) ?? 0), f.currency);
      const hist = facilityAvgRate(f.id, drawdowns);
      const rate = hist ?? (fallbackRate.trim() !== '' ? num(fallbackRate) : null);
      const profit = rate === null ? null : amt * (rate / 100) * (d / 360);
      const fee = amt * (f.admin_fee_rate / 100);
      return {
        f,
        availableSAR,
        rate,
        rateSource: hist !== null ? 'Historical avg' : rate !== null ? 'Assumed' : 'No history',
        profit,
        fee,
        cost: profit === null ? null : profit + fee,
        eligible: !f.is_frozen && availableSAR + 0.005 >= amt,
      };
    });
    const ranked = rows.filter((r) => r.eligible && r.cost !== null).sort((a, b) => (a.cost as number) - (b.cost as number));
    const unrated = rows.filter((r) => r.eligible && r.cost === null);
    const ineligible = rows.filter((r) => !r.eligible);
    return { ranked, unrated, ineligible };
  }, [facilities, drawdowns, utilizedByFacility, amt, d, fallbackRate]);

  const ready = amt > 0 && d > 0;
  const [advisorOpen, toggleAdvisorOpen] = useSectionOpen('costAdvisor');
  const best = result.ranked[0];
  const worst = result.ranked[result.ranked.length - 1];

  return (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-white p-4 shadow-sm sm:p-5">
      <div className={`flex items-center justify-between gap-2 ${advisorOpen ? 'mb-1' : ''}`}>
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <Scale className="h-4 w-4 text-indigo-600" /> Smart Drawdown Cost Advisor
        </h2>
        <SectionToggle open={advisorOpen} onToggle={toggleAdvisorOpen} label="Smart Drawdown Cost Advisor" />
      </div>
      {advisorOpen && (
        <>
          <p className="mb-4 text-xs text-slate-500">
            Estimated cost = Amount × Rate ÷ 100 × Days ÷ 360 + Amount × Admin Fee %. Rate = each lender&apos;s principal-weighted historical average.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelCls}>Borrowing Amount (SAR)</label>
              <input type="number" min="0" step="0.01" inputMode="decimal" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 1,000,000" />
            </div>
            <div>
              <label className={labelCls}>Duration (Days)</label>
              <input type="number" min="1" step="1" inputMode="numeric" className={inputCls} value={days} onChange={(e) => setDays(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Assumed Rate % (no history)</label>
              <input type="number" min="0" step="0.0001" inputMode="decimal" className={inputCls} value={fallbackRate} onChange={(e) => setFallbackRate(e.target.value)} placeholder="Optional" />
            </div>
          </div>

          {!ready ? (
            <p className="mt-4 rounded-lg bg-white/70 px-3 py-4 text-center text-sm text-slate-400">Enter an amount and duration to compare lenders.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {result.ranked.length === 0 && result.unrated.length === 0 && (
                <p className="rounded-lg bg-red-50 px-3 py-3 text-sm text-red-700">No facility has enough available balance for {fmtMoney(amt, 'SAR')}.</p>
              )}
              {result.ranked.map((r, i) => {
                const isBest = i === 0;
                const extra = best && r.cost !== null && best.cost !== null ? r.cost - best.cost : 0;
                return (
                  <div
                    key={r.f.id}
                    className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                      isBest ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-[11px] text-white">{i + 1}</span>
                        {r.f.lender_name}
                        {isBest && (
                          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">Lowest Cost · Recommended</span>
                        )}
                        {!isBest && i === result.ranked.length - 1 && result.ranked.length > 1 && (
                          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">Highest Cost</span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Rate {(r.rate as number).toFixed(2)}% ({r.rateSource}) · Admin fee {r.f.admin_fee_rate.toFixed(2)}% · Available{' '}
                        {fmtMoney(r.availableSAR, 'SAR')}
                      </p>
                    </div>
                    <div className="shrink-0 text-left sm:text-right">
                      <p className="text-base font-bold text-slate-800">{fmtMoney(r.cost as number, 'SAR')}</p>
                      <p className="text-xs text-slate-500">
                        Profit {fmtMoney(r.profit as number)} + Fee {fmtMoney(r.fee)}
                      </p>
                      {isBest && worst && worst !== best && worst.cost !== null && best.cost !== null ? (
                        <p className="text-xs font-semibold text-emerald-700">Saves {fmtMoney(worst.cost - best.cost, 'SAR')} vs highest</p>
                      ) : !isBest ? (
                        <p className="text-xs font-semibold text-red-600">+{fmtMoney(extra, 'SAR')} vs recommended</p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
              {result.unrated.map((r) => (
                <div key={r.f.id} className="flex flex-col gap-1 rounded-xl border border-dashed border-slate-300 bg-white p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <span className="font-semibold text-slate-700">{r.f.lender_name}</span>
                  <span className="text-xs text-slate-500">
                    No rate history — enter an assumed rate to rank it · Admin fee {r.f.admin_fee_rate.toFixed(2)}% ({fmtMoney(r.fee, 'SAR')})
                  </span>
                </div>
              ))}
              {result.ineligible.length > 0 && (
                <p className="pt-1 text-xs text-slate-400">
                  Insufficient balance:{' '}
                  {result.ineligible
                    .map((r) => (r.f.is_frozen ? `${r.f.lender_name} (Frozen)` : `${r.f.lender_name} (${fmtMoney(r.availableSAR, 'SAR')} available)`))
                    .join(' · ')}
                </p>
              )}
              <p className="pt-1 text-[11px] text-slate-400">Amounts in SAR equivalent. Estimates only; confirm pricing with each bank.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function FacilitiesTab({
  companyName,
  companyId,
  userId,
  canWrite,
  facilities,
  drawdowns,
  vendorTransfers,
  payables,
  payees,
  categories,
  utilizedByFacility,
  reload,
  notify,
}: {
  companyId: string;
  userId: string;
  canWrite: boolean;
  facilities: Facility[];
  drawdowns: Drawdown[];
  vendorTransfers: VendorTransfer[];
  payables: Payable[];
  payees: NamedItem[];
  categories: NamedItem[];
  utilizedByFacility: Map<string, number>;
  reload: () => Promise<void>;
  notify: Notify;
  companyName: string;
}) {
  // Column filters (the drawdown "Lender" filter doubles as the "click a lender row" filter)
  const facFilters = useColumnFilters();
  const ddFilters = useColumnFilters();
  const [facSearch, setFacSearch] = useState('');
  const [ddSearch, setDdSearch] = useState('');
  const [lenderOpen, toggleLenderOpen] = useSectionOpen('lenderSummary');
  const [ddFormOpen, toggleDdFormOpen] = useSectionOpen('newDrawdown');
  const lenderFilter = ddFilters.state.lender;
  const selectedFacility =
    lenderFilter && lenderFilter.kind === 'set' && lenderFilter.values.length === 1
      ? facilities.find((f) => f.lender_name === lenderFilter.values[0])?.id ?? null
      : null;
  const setSelectedFacility = (id: string | null) => {
    const f = id ? facilities.find((x) => x.id === id) : undefined;
    ddFilters.setCol('lender', f ? { kind: 'set', values: [f.lender_name] } : undefined);
  };

  const [showAddFacility, setShowAddFacility] = useState(false);
  const [deductionTarget, setDeductionTarget] = useState<Drawdown | null>(null);
  const [editFacility, setEditFacility] = useState<Facility | null>(null);
  const [editDrawdown, setEditDrawdown] = useState<Drawdown | null>(null);
  const [freezeTarget, setFreezeTarget] = useState<Facility | null>(null);
  const [freezeBusyId, setFreezeBusyId] = useState<string | null>(null);

  // Drawdown form
  const [facilityId, setFacilityId] = useState('');
  const [grantDate, setGrantDate] = useState(todayISO());
  const [principal, setPrincipal] = useState('');
  const [calcMode, setCalcMode] = useState<'rate' | 'exact'>('rate');
  const [durationInput, setDurationInput] = useState('90');
  const [rateInput, setRateInput] = useState('');
  const [repaymentDateInput, setRepaymentDateInput] = useState(addDays(todayISO(), 90));
  const [repaymentAmountInput, setRepaymentAmountInput] = useState('');
  const [notes, setNotes] = useState('');
  const [bankRef, setBankRef] = useState('');
  const [ddTransfers, setDdTransfers] = useState<TransferDraft[]>([]);
  const [transfersView, setTransfersView] = useState<Drawdown | null>(null);
  /** null = default ("Bank Loan Repayment", auto-created if missing). */
  const [ddCategory, setDdCategory] = useState<string | null>(null);
  const defaultBankCategory = findBankCategory(categories)?.id ?? AUTO_BANK_CATEGORY;
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    facFilters.clearAll();
    ddFilters.clearAll();
    setFacilityId('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  // Auto-draft of the "Record New Facility Drawdown" form (survives reloads / tab switches).
  const resetDrawdownForm = () => {
    setFacilityId('');
    setGrantDate(todayISO());
    setPrincipal('');
    setCalcMode('rate');
    setDurationInput('90');
    setRateInput('');
    setRepaymentDateInput(addDays(todayISO(), 90));
    setRepaymentAmountInput('');
    setNotes('');
    setBankRef('');
    setDdCategory(null);
    setDdTransfers([]);
  };
  const ddDraft = useFormDraft(
    'newDrawdown',
    {
      companyId,
      facilityId,
      grantDate,
      principal,
      calcMode,
      durationInput,
      rateInput,
      repaymentDateInput,
      repaymentAmountInput,
      notes,
      bankRef,
      ddCategory,
      ddTransfers,
    },
    (d) => {
      if (d.companyId !== companyId) return;
      setFacilityId(d.facilityId);
      setGrantDate(d.grantDate);
      setPrincipal(d.principal);
      setCalcMode(d.calcMode);
      setDurationInput(d.durationInput);
      setRateInput(d.rateInput);
      setRepaymentDateInput(d.repaymentDateInput);
      setRepaymentAmountInput(d.repaymentAmountInput);
      setNotes(d.notes);
      setBankRef(d.bankRef);
      setDdCategory(d.ddCategory);
      setDdTransfers(Array.isArray(d.ddTransfers) ? d.ddTransfers : []);
    },
  );

  const facilityById = useMemo(() => new Map(facilities.map((f) => [f.id, f])), [facilities]);
  const transfersByDrawdown = useMemo(() => {
    const m = new Map<string, VendorTransfer[]>();
    for (const t of vendorTransfers) {
      const list = m.get(t.drawdown_id);
      if (list) list.push(t);
      else m.set(t.drawdown_id, [t]);
    }
    return m;
  }, [vendorTransfers]);
  // Bank logo resolution: a facility's own logo first, else any facility of the same bank
  // (lender name, case-insensitive) that has one — so one saved logo brands every row of that bank.
  const logoByLender = useMemo(() => {
    const m = new Map<string, string>();
    for (const f of facilities) {
      const u = safeLogoUrl(f.logo_url);
      const k = f.lender_name.trim().toLowerCase();
      if (u && k && !m.has(k)) m.set(k, u);
    }
    return m;
  }, [facilities]);
  const logoFor = useCallback(
    (f: Facility | null | undefined): string | null =>
      f ? safeLogoUrl(f.logo_url) ?? logoByLender.get(f.lender_name.trim().toLowerCase()) ?? null : null,
    [logoByLender],
  );
  /** Drawdown → logo: match by facility_id, then by bank name (case-insensitive). */
  const drawdownLogo = useCallback((d: Drawdown): string | null => logoFor(facilityById.get(d.facility_id)), [logoFor, facilityById]);

  // Drop a selected lender from the drawdown form once it becomes frozen.
  useEffect(() => {
    if (facilityId && facilityById.get(facilityId)?.is_frozen) setFacilityId('');
  }, [facilityId, facilityById]);

  const marginByFacility = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drawdowns) {
      map.set(d.facility_id, (map.get(d.facility_id) ?? 0) + (d.repayment_amount - d.principal_amount));
    }
    return map;
  }, [drawdowns]);

  const outstandingByFacility = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drawdowns) map.set(d.facility_id, (map.get(d.facility_id) ?? 0) + drawdownRemaining(d));
    return map;
  }, [drawdowns]);

  const drawdownCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drawdowns) map.set(d.facility_id, (map.get(d.facility_id) ?? 0) + 1);
    return map;
  }, [drawdowns]);

  const linkedPayableCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of payables) if (p.drawdown_id) map.set(p.drawdown_id, (map.get(p.drawdown_id) ?? 0) + 1);
    return map;
  }, [payables]);

  const ddStatus = (d: Drawdown) => (d.is_repaid ? 'Repaid' : d.repaid_amount > 0 ? 'Partially Repaid' : 'Active');
  const ddCols = useMemo<ColumnDef<Drawdown>[]>(
    () => [
      { key: 'lender', label: 'Lender', kind: 'set', get: (d) => facilityById.get(d.facility_id)?.lender_name ?? '—' },
      { key: 'grant', label: 'Grant Date', kind: 'date', get: (d) => d.grant_date },
      { key: 'principal', label: 'Principal', kind: 'range', get: (d) => d.principal_amount },
      { key: 'repDate', label: 'Repayment Date', kind: 'date', get: (d) => d.repayment_date },
      { key: 'remaining', label: 'Remaining Balance', kind: 'range', get: (d) => drawdownRemaining(d) },
      { key: 'status', label: 'Status', kind: 'set', get: ddStatus },
    ],
    [facilityById],
  );
  const dc = useMemo(() => Object.fromEntries(ddCols.map((c) => [c.key, c])) as Record<string, ColumnDef<Drawdown>>, [ddCols]);
  const searchedDrawdowns = useMemo(
    () =>
      filterBySearch(drawdowns, ddSearch, (d) => {
        const f = facilityById.get(d.facility_id);
        const ts = transfersByDrawdown.get(d.id) ?? [];
        return [
          f?.lender_name,
          f?.currency,
          ddStatus(d),
          drawdownRemaining(d),
          d.repayment_amount - d.principal_amount,
          drawdownBankRef(d),
          ...ts.flatMap((t) => [t.vendor_name, t.transfer_reference_no, t.transfer_amount]),
        ];
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [drawdowns, ddSearch, facilityById, transfersByDrawdown],
  );
  const visibleDrawdowns = useMemo(
    () =>
      applyColumnFilters(searchedDrawdowns, ddCols, ddFilters.state).sort((a, b) =>
        a.repayment_date < b.repayment_date ? -1 : a.repayment_date > b.repayment_date ? 1 : 0,
      ),
    [searchedDrawdowns, ddCols, ddFilters.state],
  );

  const facCols = useMemo<ColumnDef<Facility>[]>(
    () => [
      { key: 'lender', label: 'Lender', kind: 'set', get: (f) => f.lender_name },
      { key: 'currency', label: 'Currency', kind: 'set', get: (f) => f.currency },
      { key: 'limit', label: 'General Limit', kind: 'range', get: (f) => f.total_limit },
      { key: 'available', label: 'Available Balance', kind: 'range', get: (f) => displayAvailable(f, utilizedByFacility.get(f.id) ?? 0) },
      { key: 'status', label: 'Status', kind: 'set', get: (f) => (f.is_frozen ? FROZEN_LABEL : 'Active') },
    ],
    [utilizedByFacility],
  );
  const fc = useMemo(() => Object.fromEntries(facCols.map((c) => [c.key, c])) as Record<string, ColumnDef<Facility>>, [facCols]);
  const searchedFacilities = useMemo(
    () =>
      filterBySearch(facilities, facSearch, (f) => [
        f.is_frozen ? FROZEN_LABEL : 'Active',
        utilizedByFacility.get(f.id) ?? 0,
        displayAvailable(f, utilizedByFacility.get(f.id) ?? 0),
      ]),
    [facilities, facSearch, utilizedByFacility],
  );
  const visibleFacilities = useMemo(
    () => applyColumnFilters(searchedFacilities, facCols, facFilters.state),
    [searchedFacilities, facCols, facFilters.state],
  );

  /* ---- Facility summary export ---- */
  const facHeaders = [
    'Lender',
    'Status',
    'Currency',
    'General Limit',
    'Active Utilized',
    'Available Balance',
    'Utilization %',
    'Outstanding Repayments',
    'Admin Fee %',
    'Total Profit Margin',
    'Freeze Reason',
    'Frozen At',
  ];
  const facRows = (): Cell[][] =>
    visibleFacilities.map((f) => {
      const u = utilizedByFacility.get(f.id) ?? 0;
      return [
        f.lender_name,
        f.is_frozen ? FROZEN_LABEL : 'Active',
        f.currency,
        round2(f.total_limit),
        round2(u),
        round2(displayAvailable(f, u)),
        f.total_limit > 0 ? `${((u / f.total_limit) * 100).toFixed(1)}%` : '0%',
        round2(outstandingByFacility.get(f.id) ?? 0),
        `${f.admin_fee_rate.toFixed(2)}%`,
        round2(marginByFacility.get(f.id) ?? 0),
        f.is_frozen ? f.freeze_reason ?? '' : '',
        f.is_frozen && f.frozen_at ? f.frozen_at.slice(0, 10) : '',
      ];
    });
  const facExcel = () => exportCSV(`Salaba_${fileSlug(companyName)}_Credit_Facilities_${todayISO()}.csv`, facHeaders, facRows());
  const facPdf = () => {
    const by = (fn: (f: Facility) => number) => sumByCurrency(visibleFacilities.map((f) => ({ amount: fn(f), currency: f.currency })));
    const ok = exportPDF({
      title: 'Credit Facilities Summary',
      company: companyName,
      filters: [...(facSearch.trim() ? [`Search: "${facSearch.trim()}"`] : []), ...filterSummary(facCols, facFilters.state)],
      headers: facHeaders,
      rows: facRows(),
      numericCols: [3, 4, 5, 7, 9],
      bank: { col: 0, logos: visibleFacilities.map((f) => logoFor(f)) },
      totals: [
        ['Facilities', String(visibleFacilities.length)],
        ['Frozen', String(visibleFacilities.filter((f) => f.is_frozen).length)],
        ['Total Limit', by((f) => f.total_limit)],
        ['Utilized', by((f) => utilizedByFacility.get(f.id) ?? 0)],
        ['Available (excl. frozen)', by((f) => displayAvailable(f, utilizedByFacility.get(f.id) ?? 0))],
        ['Profit Margin', by((f) => marginByFacility.get(f.id) ?? 0)],
      ],
    });
    if (!ok) notify('Pop-up blocked. Please allow pop-ups for this site to export PDF.', 'error');
  };

  /* ---- Drawdowns export ---- */
  const ddHeaders = [
    'Lender',
    'Currency',
    'Grant Date',
    'Principal',
    'Profit Rate %',
    'Duration (Days)',
    'Repayment Date',
    'Repayment Value',
    'Paid So Far',
    'Remaining Balance',
    'Profit Margin',
    'Utilized',
    'Status',
    'Bank Ref #',
    'Vendor(s)',
    'Vendor Transfer Ref(s)',
    'Transferred to Vendors',
    'Notes',
  ];
  const ddRows = (): Cell[][] =>
    visibleDrawdowns.map((d) => {
      const f = facilityById.get(d.facility_id);
      const duration = d.duration_days ?? daysBetween(d.grant_date, d.repayment_date);
      const rate = d.profit_rate ?? impliedRate(d.principal_amount, d.repayment_amount, duration);
      const paid = d.is_repaid ? d.repayment_amount : Math.min(d.repaid_amount, d.repayment_amount);
      return [
        f?.lender_name ?? '',
        f?.currency ?? '',
        d.grant_date,
        round2(d.principal_amount),
        rate === null ? '' : rate.toFixed(2),
        duration,
        d.repayment_date,
        round2(d.repayment_amount),
        round2(paid),
        round2(drawdownRemaining(d)),
        round2(d.repayment_amount - d.principal_amount),
        round2(drawdownUtilized(d)),
        ddStatus(d),
        drawdownBankRef(d),
        (transfersByDrawdown.get(d.id) ?? []).map((t) => t.vendor_name).join('; '),
        (transfersByDrawdown.get(d.id) ?? []).map((t) => t.transfer_reference_no || '—').join('; '),
        round2((transfersByDrawdown.get(d.id) ?? []).reduce((s, t) => s + t.transfer_amount, 0)),
        drawdownNoteText(d),
      ];
    });
  const ddExcel = () => exportCSV(`Salaba_${fileSlug(companyName)}_Drawdowns_${todayISO()}.csv`, ddHeaders, ddRows());
  const ddPdf = () => {
    const by = (fn: (d: Drawdown) => number) =>
      sumByCurrency(visibleDrawdowns.map((d) => ({ amount: fn(d), currency: facilityById.get(d.facility_id)?.currency ?? 'SAR' })));
    const ok = exportPDF({
      title: 'Facility Drawdowns',
      company: companyName,
      filters: [...(ddSearch.trim() ? [`Search: "${ddSearch.trim()}"`] : []), ...filterSummary(ddCols, ddFilters.state)],
      headers: ddHeaders,
      rows: ddRows(),
      numericCols: [3, 7, 8, 9, 10, 11, 16],
      bank: { col: 0, logos: visibleDrawdowns.map((d) => drawdownLogo(d)) },
      totals: [
        ['Drawdowns', String(visibleDrawdowns.length)],
        ['Principal', by((d) => d.principal_amount)],
        ['Repayment Value', by((d) => d.repayment_amount)],
        ['Remaining', by((d) => drawdownRemaining(d))],
        ['Profit Margin', by((d) => d.repayment_amount - d.principal_amount)],
      ],
    });
    if (!ok) notify('Pop-up blocked. Please allow pop-ups for this site to export PDF.', 'error');
  };

  const formFacility = facilityById.get(facilityId) ?? null;
  const formAvailable = formFacility ? displayAvailable(formFacility, utilizedByFacility.get(formFacility.id) ?? 0) : 0;

  /* Calculator */
  const calc = useMemo(() => {
    const p = round2(num(principal));
    if (calcMode === 'rate') {
      const days = Math.max(0, Math.round(num(durationInput)));
      const rate = num(rateInput);
      const margin = round2(p * (rate / 100) * (days / 360));
      return {
        principal: p,
        durationDays: days,
        profitRate: rate as number | null,
        repaymentDate: grantDate && days > 0 ? addDays(grantDate, days) : '',
        margin,
        repaymentAmount: round2(p + margin),
      };
    }
    const days = grantDate && repaymentDateInput ? daysBetween(grantDate, repaymentDateInput) : 0;
    const repayment = round2(num(repaymentAmountInput));
    return {
      principal: p,
      durationDays: days,
      profitRate: impliedRate(p, repayment, days),
      repaymentDate: repaymentDateInput,
      margin: round2(repayment - p),
      repaymentAmount: repayment,
    };
  }, [principal, calcMode, durationInput, rateInput, grantDate, repaymentDateInput, repaymentAmountInput]);

  const submitDrawdown = async (e: FormEvent) => {
    e.preventDefault();
    if (!formFacility) {
      notify('Please select a lender.', 'error');
      return;
    }
    if (formFacility.is_frozen) {
      notify(`${formFacility.lender_name} is frozen (${formFacility.freeze_reason || 'under renewal'}). Unfreeze it before recording new drawdowns.`, 'error');
      return;
    }
    if (calc.principal <= 0) {
      notify('Principal amount must be greater than zero.', 'error');
      return;
    }
    if (!grantDate || calc.durationDays <= 0 || !calc.repaymentDate) {
      notify(calcMode === 'rate' ? 'Duration must be at least 1 day.' : 'Repayment date must be after the grant date.', 'error');
      return;
    }
    if (calcMode === 'rate' && num(rateInput) < 0) {
      notify('Profit rate cannot be negative.', 'error');
      return;
    }
    if (calc.repaymentAmount < calc.principal) {
      notify('Repayment amount cannot be less than the principal.', 'error');
      return;
    }
    if (calc.principal > formAvailable + 0.005) {
      notify(`Principal exceeds the available balance (${fmtMoney(formAvailable, formFacility.currency)}).`, 'error');
      return;
    }
    const transferError = validateTransferDrafts(ddTransfers, [], payables, formFacility.currency);
    if (transferError) {
      notify(transferError, 'error');
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from('facility_drawdowns')
      .insert({
        company_id: companyId,
        facility_id: formFacility.id,
        grant_date: grantDate,
        principal_amount: calc.principal,
        repayment_date: calc.repaymentDate,
        repayment_amount: calc.repaymentAmount,
        repaid_amount: 0,
        profit_rate: calc.profitRate,
        duration_days: calc.durationDays,
        is_repaid: false,
        bank_reference_no: bankRef.trim() || null,
        notes: notes.trim(),
        created_by: userId,
      })
      .select('*')
      .single();
    if (error || !data) {
      setSaving(false);
      notify(`Could not save drawdown: ${error ? error.message : 'no data returned'}`, 'error');
      return;
    }

    // Automatic sync: add the repayment to the unified payments schedule.
    let synced = true;
    try {
      let categoryId: string | null = null;
      try {
        categoryId = await resolveDrawdownCategory(companyId, ddCategory ?? defaultBankCategory, categories);
      } catch (catErr) {
        notify(`Could not create the "${BANK_CATEGORY_NAME}" category: ${errorMessage(catErr)}`, 'error');
      }
      await insertBankRepaymentPayable(mapDrawdown(data as Row), formFacility, payees, userId, categoryId);
    } catch (err) {
      synced = false;
      notify(`Drawdown saved, but its repayment could not be added to the payments schedule: ${errorMessage(err)}`, 'error');
    }
    // Vendor transfers funded from this drawdown (+ settle linked payables).
    if (ddTransfers.some((t) => !isBlankDraft(t))) {
      try {
        const warnings = await syncVendorTransfers({
          drawdownId: str((data as Row).id),
          companyId,
          drafts: ddTransfers,
          existing: [],
          payables,
          payees,
          userId,
          defaultDate: grantDate,
          bankRef: bankRef.trim(),
        });
        if (warnings.length) {
          synced = false;
          notify(`Drawdown saved. ${warnings.join(' ')}`, 'error');
        }
      } catch (err) {
        synced = false;
        notify(`Drawdown saved, but its vendor transfers could not be saved: ${errorMessage(err)}`, 'error');
      }
    }
    setSaving(false);
    setPrincipal('');
    setRepaymentAmountInput('');
    setNotes('');
    setBankRef('');
    setDdTransfers([]);
    setDdCategory(null);
    ddDraft.clear();
    await reload();
    if (synced) notify(`Drawdown added. Repayment of ${fmtMoney(calc.repaymentAmount, formFacility.currency)} scheduled for ${fmtDate(calc.repaymentDate)}.`);
  };

  const reopenDrawdown = async (d: Drawdown) => {
    const fac = facilityById.get(d.facility_id);
    if (fac?.is_frozen) {
      notify(`${fac.lender_name} is frozen — reopening would re-utilize its limit. Unfreeze the facility first.`, 'error');
      return;
    }
    if (!window.confirm('Reopen this drawdown? Paid-so-far will be reset to zero and the full principal re-utilized.')) return;
    setBusyId(d.id);
    const { error } = await supabase.from('facility_drawdowns').update({ is_repaid: false, repaid_amount: 0 }).eq('id', d.id);
    if (!error) {
      const { error: pErr } = await supabase
        .from('payables')
        .update({ paid_amount: 0, status: 'Unpaid' })
        .eq('drawdown_id', d.id);
      if (pErr) notify(`Drawdown reopened, but the linked payment could not be reset: ${pErr.message}`, 'error');
    }
    setBusyId(null);
    if (error) {
      notify(`Update failed: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Drawdown reopened — principal re-utilized.');
  };

  const markRepaid = async (d: Drawdown) => {
    const f = facilityById.get(d.facility_id);
    if (!window.confirm(`Mark this drawdown as fully repaid (${fmtMoney(drawdownRemaining(d), f?.currency)} remaining)?`)) return;
    setBusyId(d.id);
    const { error } = await supabase
      .from('facility_drawdowns')
      .update({ repaid_amount: d.repayment_amount, is_repaid: true })
      .eq('id', d.id);
    if (!error && (linkedPayableCount.get(d.id) ?? 0) > 0) {
      const { error: pErr } = await supabase
        .from('payables')
        .update({ paid_amount: d.repayment_amount, status: 'Paid' })
        .eq('drawdown_id', d.id);
      if (pErr) notify(`Drawdown repaid, but the linked payment could not be updated: ${pErr.message}`, 'error');
    }
    setBusyId(null);
    if (error) {
      notify(`Update failed: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Drawdown marked repaid — principal released to the facility limit.');
  };

  const deleteDrawdown = async (d: Drawdown) => {
    const linked = linkedPayableCount.get(d.id) ?? 0;
    const msg = linked
      ? 'Delete this drawdown and its linked repayment in the payments schedule? This cannot be undone.'
      : 'Delete this drawdown? This cannot be undone.';
    const ownTransfers = transfersByDrawdown.get(d.id) ?? [];
    const settledByTransfers = ownTransfers.filter((t) => t.payable_id).length;
    const fullMsg = settledByTransfers
      ? `${msg}\n\n${settledByTransfers} vendor transfer(s) of this drawdown are linked to payables; those payments will be reversed.`
      : msg;
    if (!window.confirm(fullMsg)) return;
    setBusyId(d.id);
    if (settledByTransfers) {
      const warnings = await applyTransferPayments({
        before: ownTransfers.map((t) => ({ payable_id: t.payable_id, amount: t.transfer_amount })),
        after: [],
        payables,
        userId,
        note: `Drawdown deleted${drawdownBankRef(d) ? ` (Bank Ref: ${drawdownBankRef(d)})` : ''}`,
      });
      if (warnings.length) notify(warnings.join(' '), 'error');
    }
    if (linked) {
      const { error: pErr } = await supabase.from('payables').delete().eq('drawdown_id', d.id);
      if (pErr) {
        setBusyId(null);
        notify(`Could not delete the linked repayment: ${pErr.message}`, 'error');
        return;
      }
    }
    const { error } = await supabase.from('facility_drawdowns').delete().eq('id', d.id);
    setBusyId(null);
    if (error) {
      notify(`Could not delete drawdown: ${error.message}`, 'error');
      await reload();
      return;
    }
    await reload();
    notify('Drawdown deleted.');
  };

  const deleteFacility = async (f: Facility) => {
    if ((drawdownCount.get(f.id) ?? 0) > 0) {
      notify('This facility has drawdowns and cannot be deleted.', 'error');
      return;
    }
    if (!window.confirm(`Delete facility "${f.lender_name}"?`)) return;
    const { error } = await supabase.from('credit_facilities').delete().eq('id', f.id);
    if (error) {
      notify(`Could not delete facility: ${error.message}`, 'error');
      return;
    }
    if (selectedFacility === f.id) setSelectedFacility(null);
    await reload();
    notify('Facility deleted.');
  };

  /** Unfreeze immediately restores the facility's unused limit to liquidity. */
  const unfreezeFacility = async (f: Facility) => {
    setFreezeBusyId(f.id);
    const { error } = await supabase.from('credit_facilities').update({ is_frozen: false, freeze_reason: null, frozen_at: null }).eq('id', f.id);
    setFreezeBusyId(null);
    if (error) {
      notify(`Could not unfreeze facility: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify(`${f.lender_name} unfrozen — its unused limit is available again.`);
  };

  const cur = formFacility?.currency;

  /** Weighted average financing rate across active drawdowns (weight = outstanding principal, SAR equiv.). */
  const weightedRate = useMemo(() => computeWeightedRate(drawdowns, facilityById), [drawdowns, facilityById]);

  return (
    <div className="space-y-6">
      {/* Lender summary */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5 ${lenderOpen ? 'border-b border-slate-200' : ''}`}>
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <Landmark className="h-4 w-4 text-emerald-600" /> Lender Summary
            <span
              className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700"
              title={
                weightedRate
                  ? `Weighted by outstanding principal of ${weightedRate.count} active drawdown(s): ${fmtMoney(weightedRate.weight, 'SAR')} (SAR equiv.)`
                  : 'No active drawdowns with a known rate'
              }
            >
              <Percent className="h-3.5 w-3.5" />
              Weighted Avg Rate: {weightedRate ? `${weightedRate.rate.toFixed(2)}%` : '—'}
              {weightedRate && <span className="font-normal text-indigo-500">· {weightedRate.count} active</span>}
            </span>
          </h2>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <ExportButtons onExcel={facExcel} onPdf={facPdf} count={visibleFacilities.length} />
            {canWrite && (
              <button type="button" className={btnPrimary} onClick={() => setShowAddFacility(true)}>
                <Plus className="h-4 w-4" /> Add Facility
              </button>
            )}
            <SectionToggle open={lenderOpen} onToggle={toggleLenderOpen} label="Lender Summary" />
          </div>
        </div>
        {lenderOpen && (
          <>
            <TableSearchBar value={facSearch} onChange={setFacSearch} placeholder="Search lender, limit, amount, status…" shown={visibleFacilities.length} total={facilities.length} />
            <FilterChipsBar
              cols={facCols}
              filters={facFilters}
              extras={searchChipFor(facSearch, () => setFacSearch(''))}
              onClearAll={() => {
                facFilters.clearAll();
                setFacSearch('');
              }}
            />
            <MobileFilterBar cols={facCols} rows={searchedFacilities} filters={facFilters} />
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <FilterTh label="Lender" col={fc.lender} rows={searchedFacilities} filters={facFilters} />
                    <FilterTh label="Currency" col={fc.currency} rows={searchedFacilities} filters={facFilters} />
                    <FilterTh label="General Limit" col={fc.limit} rows={searchedFacilities} filters={facFilters} align="right" />
                    <th className="px-4 py-3 text-right">Active Utilized</th>
                    <FilterTh label="Available Balance" col={fc.available} rows={searchedFacilities} filters={facFilters} align="right" />
                    <th className="px-4 py-3 text-right">Outstanding Repayments</th>
                    <th className="px-4 py-3 text-right">Admin Fee %</th>
                    <th className="px-4 py-3 text-right">Total Profit Margin</th>
                    {canWrite && <th className="px-4 py-3" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleFacilities.length === 0 ? (
                    <EmptyRow colSpan={canWrite ? 9 : 8} text={facilities.length === 0 ? 'No credit facilities yet.' : 'No facilities match the filters.'} />
                  ) : (
                    visibleFacilities.map((f) => {
                      const utilized = utilizedByFacility.get(f.id) ?? 0;
                      const available = displayAvailable(f, utilized);
                      const theoretical = f.total_limit - utilized;
                      const pct = f.total_limit > 0 ? Math.min(100, (utilized / f.total_limit) * 100) : 0;
                      const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';
                      const active = selectedFacility === f.id;
                      return (
                        <tr
                          key={f.id}
                          onClick={() => setSelectedFacility(active ? null : f.id)}
                          className={`cursor-pointer transition ${active ? 'bg-emerald-50' : f.is_frozen ? 'bg-sky-50/50 hover:bg-sky-50' : 'hover:bg-slate-50'}`}
                        >
                          <td className="min-w-[220px] px-4 py-3">
                            <div className="flex items-center justify-between gap-2">
                              <BankBadge name={f.lender_name} logoUrl={logoFor(f)} size="md" />
                              <span className="text-xs text-slate-500">{pct.toFixed(1)}%</span>
                            </div>
                            {f.is_frozen && <FrozenBadge facility={f} />}
                            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-600">{f.currency}</span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(f.total_limit, f.currency)}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-right text-amber-700">{fmtMoney(utilized, f.currency)}</td>
                          <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${f.is_frozen ? 'text-sky-700' : available < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                            {f.is_frozen ? (
                              <div title={`Unused limit not usable while frozen: ${fmtMoney(theoretical, f.currency)}`}>
                                {theoretical > 0 && <div className="text-xs font-normal text-slate-400 line-through">{fmtMoney(theoretical, f.currency)}</div>}
                                <div>{fmtMoney(0, f.currency)}</div>
                                <div className="text-[11px] font-medium text-sky-600">Available (Frozen)</div>
                              </div>
                            ) : (
                              fmtMoney(available, f.currency)
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(outstandingByFacility.get(f.id) ?? 0, f.currency)}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">{f.admin_fee_rate.toFixed(2)}%</td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{fmtMoney(marginByFacility.get(f.id) ?? 0, f.currency)}</td>
                          {canWrite && (
                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              <FreezeToggleButton
                                facility={f}
                                busy={freezeBusyId === f.id}
                                compact
                                onFreeze={() => setFreezeTarget(f)}
                                onUnfreeze={() => void unfreezeFacility(f)}
                              />
                              <button
                                type="button"
                                className="inline-flex items-center justify-center rounded-md p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600 sm:p-1.5"
                                title="Edit facility"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditFacility(f);
                                }}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                className={btnDangerGhost}
                                title={(drawdownCount.get(f.id) ?? 0) > 0 ? 'Has drawdowns' : 'Delete facility'}
                                disabled={(drawdownCount.get(f.id) ?? 0) > 0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void deleteFacility(f);
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile: lender summary cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {visibleFacilities.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-slate-400">
                  {facilities.length === 0 ? 'No credit facilities yet.' : 'No facilities match the filters.'}
                </p>
              ) : (
                visibleFacilities.map((f) => {
                  const utilized = utilizedByFacility.get(f.id) ?? 0;
                  const available = displayAvailable(f, utilized);
                  const pct = f.total_limit > 0 ? Math.min(100, (utilized / f.total_limit) * 100) : 0;
                  const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';
                  const active = selectedFacility === f.id;
                  return (
                    <div
                      key={f.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedFacility(active ? null : f.id)}
                      className={`space-y-3 px-4 py-4 transition ${active ? 'bg-emerald-50' : 'active:bg-slate-50'}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <BankBadge name={f.lender_name} logoUrl={logoFor(f)} size="md" nameClassName="text-base font-semibold text-slate-800" />
                        <span className="shrink-0 text-xs font-semibold text-slate-500">{pct.toFixed(1)}% used</span>
                      </div>
                      {f.is_frozen && <FrozenBadge facility={f} />}
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <MiniStat label="General Limit" value={fmtMoney(f.total_limit, f.currency)} />
                        <MiniStat label="Active Utilized" value={fmtMoney(utilized, f.currency)} tone="amber" />
                        <MiniStat
                          label={f.is_frozen ? 'Available (Frozen)' : 'Available Balance'}
                          value={fmtMoney(available, f.currency)}
                          tone={f.is_frozen ? undefined : available < 0 ? 'red' : 'green'}
                        />
                        <MiniStat label="Profit Margin" value={fmtMoney(marginByFacility.get(f.id) ?? 0, f.currency)} />
                        <MiniStat label="Outstanding" value={fmtMoney(outstandingByFacility.get(f.id) ?? 0, f.currency)} />
                        <MiniStat label="Admin Fee" value={`${f.admin_fee_rate.toFixed(2)}%`} />
                      </div>
                      <p className="text-xs text-emerald-700">{active ? 'Showing this lender\'s drawdowns below · tap to clear' : 'Tap to filter drawdowns'}</p>
                      {canWrite && (
                        <div className="grid grid-cols-2 gap-2">
                          <FreezeToggleButton
                            facility={f}
                            busy={freezeBusyId === f.id}
                            onFreeze={() => setFreezeTarget(f)}
                            onUnfreeze={() => void unfreezeFacility(f)}
                          />
                          <button
                            type="button"
                            className={`${btnSecondary} min-h-[44px] w-full`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditFacility(f);
                            }}
                          >
                            <Pencil className="h-4 w-4" /> Edit Facility
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>

      {/* Executive treasury tools */}
      <MaturityLadder drawdowns={drawdowns} facilityById={facilityById} />
      {facilities.length > 0 && <CostAdvisor facilities={facilities} drawdowns={drawdowns} utilizedByFacility={utilizedByFacility} />}

      {/* Drawdown form with 2-mode calculator */}
      {canWrite && facilities.length > 0 && (
        <form onSubmit={submitDrawdown} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className={`flex flex-wrap items-center justify-between gap-3 ${ddFormOpen ? 'mb-4' : ''}`}>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
              <Calculator className="h-4 w-4 text-emerald-600" /> Record New Facility Drawdown
              <DraftControls
                dirty={ddDraft.dirty}
                onDiscard={() => {
                  resetDrawdownForm();
                  ddDraft.clear();
                }}
              />
            </h2>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              {ddFormOpen && (
              <div className="grid w-full grid-cols-2 rounded-lg bg-slate-100 p-1 text-xs font-semibold sm:w-auto">
                <button
                  type="button"
                  onClick={() => setCalcMode('rate')}
                  className={`rounded-md px-3 py-2 transition sm:py-1.5 ${calcMode === 'rate' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
                >
                  A · By Duration &amp; Rate
                </button>
                <button
                  type="button"
                  onClick={() => setCalcMode('exact')}
                  className={`rounded-md px-3 py-2 transition sm:py-1.5 ${calcMode === 'exact' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
                >
                  B · By Repayment Value &amp; Date
                </button>
              </div>
              )}
              <SectionToggle open={ddFormOpen} onToggle={toggleDdFormOpen} label="Record New Facility Drawdown" />
            </div>
          </div>
          {ddFormOpen && (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-6">
                <div className="lg:col-span-2">
                  <label className={labelCls}>Lender</label>
                  <select className={inputCls} value={facilityId} onChange={(e) => setFacilityId(e.target.value)} required>
                    <option value="">— Select lender —</option>
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id} disabled={f.is_frozen}>
                        {f.lender_name} ({f.currency}){f.is_frozen ? ' (Frozen - Unavailable)' : ''}
                      </option>
                    ))}
                  </select>
                  {formFacility && !formFacility.is_frozen && (
                    <p className="mt-1 text-xs text-slate-500">Available: {fmtMoney(formAvailable, formFacility.currency)}</p>
                  )}
                  {facilities.some((f) => f.is_frozen) && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-sky-700">
                      <Snowflake className="h-3.5 w-3.5" /> Frozen facilities can&apos;t take new drawdowns until unfrozen.
                    </p>
                  )}
                </div>
                <div>
                  <label className={labelCls}>Grant Date</label>
                  <input type="date" className={inputCls} value={grantDate} onChange={(e) => setGrantDate(e.target.value)} required />
                </div>
                <div>
                  <label className={labelCls}>Principal Amount</label>
                  <input type="number" min="0" step="0.01" className={inputCls} value={principal} onChange={(e) => setPrincipal(e.target.value)} placeholder="0.00" required />
                </div>

                {calcMode === 'rate' ? (
                  <>
                    <div>
                      <label className={labelCls}>Duration (Days)</label>
                      <input type="number" min="1" step="1" className={inputCls} value={durationInput} onChange={(e) => setDurationInput(e.target.value)} required />
                    </div>
                    <div>
                      <label className={labelCls}>Profit Rate (%)</label>
                      <input type="number" min="0" step="0.0001" className={inputCls} value={rateInput} onChange={(e) => setRateInput(e.target.value)} placeholder="e.g. 6.5" required />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className={labelCls}>Repayment Date</label>
                      <input type="date" className={inputCls} value={repaymentDateInput} onChange={(e) => setRepaymentDateInput(e.target.value)} required />
                    </div>
                    <div>
                      <label className={labelCls}>Repayment Amount</label>
                      <input type="number" min="0" step="0.01" className={inputCls} value={repaymentAmountInput} onChange={(e) => setRepaymentAmountInput(e.target.value)} placeholder="0.00" required />
                    </div>
                  </>
                )}

                <div className="md:col-span-3 lg:col-span-6">
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 sm:grid-cols-3 lg:grid-cols-5">
                    <CalcCell label="Repayment Date" value={calc.repaymentDate ? fmtDate(calc.repaymentDate) : '—'} auto={calcMode === 'rate'} />
                    <CalcCell label="Duration" value={`${calc.durationDays} days`} auto={calcMode === 'exact'} />
                    <CalcCell
                      label="Profit Rate"
                      value={calc.profitRate === null ? '—' : `${calc.profitRate.toFixed(calcMode === 'rate' ? 2 : 4)}%`}
                      auto={calcMode === 'exact'}
                    />
                    <CalcCell label="Profit Margin" value={fmtMoney(calc.margin, cur)} auto danger={calc.margin < 0} />
                    <CalcCell label="Repayment Amount" value={fmtMoney(calc.repaymentAmount, cur)} auto={calcMode === 'rate'} strong />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {calcMode === 'rate'
                      ? 'Profit Margin = Principal × (Rate ÷ 100) × (Days ÷ 360). Repayment Date = Grant Date + Days.'
                      : 'Duration = Repayment Date − Grant Date. Profit Margin = Repayment Amount − Principal. Rate shown is the implied annual rate (360-day basis).'}
                  </p>
                </div>

                <div className="md:col-span-1 lg:col-span-2">
                  <label className={labelCls}>Category</label>
                  <DrawdownCategorySelect categories={categories} value={ddCategory ?? defaultBankCategory} onChange={setDdCategory} />
                </div>
                <div className="md:col-span-1 lg:col-span-1">
                  <label className={labelCls}>Bank Reference #</label>
                  <input className={inputCls} value={bankRef} onChange={(e) => setBankRef(e.target.value)} placeholder="e.g. TRF-2026-0147" />
                </div>
                <div className="md:col-span-1 lg:col-span-2">
                  <label className={labelCls}>Notes</label>
                  <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
                </div>
                <div className="md:col-span-3 lg:col-span-6">
                  <VendorTransfersEditor
                    drafts={ddTransfers}
                    setDrafts={setDdTransfers}
                    principal={calc.principal}
                    currency={cur}
                    payees={payees}
                    payables={payables}
                    existing={[]}
                    defaultDate={grantDate}
                  />
                </div>
                <div className="flex items-end md:col-start-3 lg:col-start-6">
                  <button type="submit" className={`${btnPrimary} w-full`} disabled={saving}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Add Drawdown
                  </button>
                </div>
              </div>
            </>
          )}
        </form>
      )}

      {/* Drawdowns table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-700">
            <Banknote className="h-4 w-4 text-emerald-600" /> Facility Drawdowns
            {selectedFacility && (
              <span className="rounded-full bg-emerald-100 py-0.5 pl-0.5 pr-2 text-xs font-semibold text-emerald-700">
                <BankBadge
                  name={facilityById.get(selectedFacility)?.lender_name ?? ''}
                  logoUrl={logoFor(facilityById.get(selectedFacility))}
                  nameClassName="font-semibold text-emerald-700"
                  className="gap-1.5"
                />
              </span>
            )}
            <span className="text-slate-400">({visibleDrawdowns.length})</span>
          </h2>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <ExportButtons onExcel={ddExcel} onPdf={ddPdf} count={visibleDrawdowns.length} />
          </div>
        </div>
        <TableSearchBar
          value={ddSearch}
          onChange={setDdSearch}
          placeholder="Search bank ref #, vendor transfer ref #, vendor name, lender, amount, date…"
          shown={visibleDrawdowns.length}
          total={drawdowns.length}
        />
        <FilterChipsBar
          cols={ddCols}
          filters={ddFilters}
          extras={searchChipFor(ddSearch, () => setDdSearch(''))}
          onClearAll={() => {
            ddFilters.clearAll();
            setDdSearch('');
          }}
        />
        <MobileFilterBar cols={ddCols} rows={searchedDrawdowns} filters={ddFilters} />
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <FilterTh label="Lender" col={dc.lender} rows={searchedDrawdowns} filters={ddFilters} />
                <FilterTh label="Grant Date" col={dc.grant} rows={searchedDrawdowns} filters={ddFilters} />
                <FilterTh label="Principal" col={dc.principal} rows={searchedDrawdowns} filters={ddFilters} align="right" />
                <th className="px-4 py-3">Vendor / Transfer Ref</th>
                <th className="px-4 py-3 text-right">Rate</th>
                <th className="px-4 py-3 text-right">Duration</th>
                <FilterTh label="Repayment Date" col={dc.repDate} rows={searchedDrawdowns} filters={ddFilters} />
                <th className="px-4 py-3 text-right">Repayment Value</th>
                <th className="px-4 py-3 text-right">Paid So Far</th>
                <FilterTh label="Remaining Balance" col={dc.remaining} rows={searchedDrawdowns} filters={ddFilters} align="right" />
                <th className="px-4 py-3 text-right">Profit Margin</th>
                <th className="px-4 py-3 text-right">Utilized</th>
                <FilterTh label="Status" col={dc.status} rows={searchedDrawdowns} filters={ddFilters} />
                {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleDrawdowns.length === 0 ? (
                <EmptyRow colSpan={canWrite ? 14 : 13} text={drawdowns.length === 0 ? 'No drawdowns yet.' : 'No drawdowns match the filters.'} />
              ) : (
                visibleDrawdowns.map((d) => {
                  const f = facilityById.get(d.facility_id);
                  const c = f?.currency;
                  const margin = d.repayment_amount - d.principal_amount;
                  const duration = d.duration_days ?? daysBetween(d.grant_date, d.repayment_date);
                  const remaining = drawdownRemaining(d);
                  const paidSoFar = d.is_repaid ? d.repayment_amount : Math.min(d.repaid_amount, d.repayment_amount);
                  const daysToRepay = daysBetween(todayISO(), d.repayment_date);
                  const rate = d.profit_rate ?? impliedRate(d.principal_amount, d.repayment_amount, duration);
                  const progress = d.repayment_amount > 0 ? Math.min(100, (paidSoFar / d.repayment_amount) * 100) : 0;
                  return (
                    <tr key={d.id} className={`hover:bg-slate-50 ${d.is_repaid ? 'text-slate-400' : ''}`}>
                      <td className="whitespace-nowrap px-4 py-3 font-medium" title={d.notes || undefined}>
                        <BankBadge
                          name={f?.lender_name ?? '—'}
                          logoUrl={drawdownLogo(d)}
                          nameClassName={`font-semibold ${d.is_repaid ? 'text-slate-400' : 'text-slate-800'}`}
                          className={d.is_repaid ? 'opacity-70' : ''}
                        />
                        {drawdownNoteText(d) && <p className="max-w-[180px] truncate text-xs font-normal text-slate-400">{drawdownNoteText(d)}</p>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {fmtDate(d.grant_date)}
                        {drawdownBankRef(d) && (
                          <p className="mt-0.5 max-w-[160px] truncate text-[11px] font-medium text-indigo-600" title="Bank Reference #">
                            #{drawdownBankRef(d)}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(d.principal_amount, c)}</td>
                      <td className="px-4 py-3 text-xs">
                        <VendorTransferCell transfers={transfersByDrawdown.get(d.id) ?? []} onOpen={() => setTransfersView(d)} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{rate === null ? '—' : `${rate.toFixed(2)}%`}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{duration} days</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {fmtDate(d.repayment_date)}
                        {!d.is_repaid && daysToRepay < 0 && <span className="ml-2 text-xs font-semibold text-red-600">overdue</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(d.repayment_amount, c)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {fmtMoney(paidSoFar, c)}
                        <div className="ml-auto mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                        </div>
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${remaining > 0 ? 'text-slate-800' : ''}`}>
                        {fmtMoney(remaining, c)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(margin, c)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-amber-700">{fmtMoney(drawdownUtilized(d), c)}</td>
                      <td className="px-4 py-3">
                        {d.is_repaid ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Repaid
                          </span>
                        ) : d.repaid_amount > 0 ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700">
                            <CircleDollarSign className="h-3 w-3" /> Partially Repaid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                            <CalendarClock className="h-3 w-3" /> Active
                          </span>
                        )}
                      </td>
                      {canWrite && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {d.is_repaid ? (
                              <button
                                type="button"
                                disabled={busyId === d.id}
                                onClick={() => void reopenDrawdown(d)}
                                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                              >
                                {busyId === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                                Reopen
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyId === d.id}
                                onClick={() => setDeductionTarget(d)}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                              >
                                <Banknote className="h-3.5 w-3.5" /> Record Deduction / Partial Repay
                              </button>
                            )}
                            {!d.is_repaid && (
                              <button
                                type="button"
                                disabled={busyId === d.id}
                                onClick={() => void markRepaid(d)}
                                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                              >
                                {busyId === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                                Mark Repaid
                              </button>
                            )}
                            <button
                              type="button"
                              className="inline-flex items-center justify-center rounded-md p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600 sm:p-1.5"
                              disabled={busyId === d.id}
                              onClick={() => setEditDrawdown(d)}
                              title="Edit drawdown"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              className={btnDangerGhost}
                              disabled={busyId === d.id}
                              onClick={() => void deleteDrawdown(d)}
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile: drawdown cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {visibleDrawdowns.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-400">No drawdowns to display.</p>
          ) : (
            visibleDrawdowns.map((d) => {
              const f = facilityById.get(d.facility_id);
              const c = f?.currency;
              const remaining = drawdownRemaining(d);
              const paidSoFar = d.is_repaid ? d.repayment_amount : Math.min(d.repaid_amount, d.repayment_amount);
              const progress = d.repayment_amount > 0 ? Math.min(100, (paidSoFar / d.repayment_amount) * 100) : 0;
              const duration = d.duration_days ?? daysBetween(d.grant_date, d.repayment_date);
              const overdue = !d.is_repaid && daysBetween(todayISO(), d.repayment_date) < 0;
              return (
                <div key={d.id} className={`space-y-3 px-4 py-4 ${d.is_repaid ? 'opacity-70' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <BankBadge name={f?.lender_name ?? '—'} logoUrl={drawdownLogo(d)} size="md" nameClassName="text-base font-semibold text-slate-800" />
                      {drawdownBankRef(d) && <BankRefBadge refNo={drawdownBankRef(d)} />}
                      {drawdownNoteText(d) && <p className="break-words text-xs text-slate-500">{drawdownNoteText(d)}</p>}
                    </div>
                    {d.is_repaid ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Repaid
                      </span>
                    ) : d.repaid_amount > 0 ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700">
                        <CircleDollarSign className="h-3 w-3" /> Partial
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                        <CalendarClock className="h-3 w-3" /> Active
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <MiniStat label="Grant Date" value={fmtDate(d.grant_date)} />
                    <MiniStat label="Repayment Date" value={fmtDate(d.repayment_date)} tone={overdue ? 'red' : undefined} />
                    <MiniStat label="Principal" value={fmtMoney(d.principal_amount, c)} />
                    <MiniStat label="Repayment Value" value={fmtMoney(d.repayment_amount, c)} />
                    <MiniStat label="Paid So Far" value={fmtMoney(paidSoFar, c)} tone="green" />
                    <MiniStat label="Remaining" value={fmtMoney(remaining, c)} tone={remaining > 0 ? 'strong' : undefined} />
                  </div>
                  {(transfersByDrawdown.get(d.id) ?? []).length > 0 && (
                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                      <p className="mb-1 font-semibold uppercase tracking-wide text-slate-500">Vendor / Transfer Ref</p>
                      <VendorTransferCell transfers={transfersByDrawdown.get(d.id) ?? []} onOpen={() => setTransfersView(d)} />
                    </div>
                  )}
                  <div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {duration} days · margin {fmtMoney(d.repayment_amount - d.principal_amount, c)}
                      {overdue && <span className="font-semibold text-red-600"> · overdue</span>}
                    </p>
                  </div>
                  {canWrite && (
                    <div className="grid grid-cols-2 gap-2">
                      {d.is_repaid ? (
                        <button
                          type="button"
                          className={`${btnSecondary} col-span-2 min-h-[44px]`}
                          disabled={busyId === d.id}
                          onClick={() => void reopenDrawdown(d)}
                        >
                          <RotateCcw className="h-4 w-4" /> Reopen
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className={`${btnPrimary} col-span-2 min-h-[44px]`}
                            disabled={busyId === d.id}
                            onClick={() => setDeductionTarget(d)}
                          >
                            <Banknote className="h-4 w-4" /> Record Deduction
                          </button>
                          <button
                            type="button"
                            className={`${btnSecondary} min-h-[44px]`}
                            disabled={busyId === d.id}
                            onClick={() => void markRepaid(d)}
                          >
                            {busyId === d.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Mark Repaid
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className={`${btnSecondary} min-h-[44px]`}
                        disabled={busyId === d.id}
                        onClick={() => setEditDrawdown(d)}
                      >
                        <Pencil className="h-4 w-4" /> Edit
                      </button>
                      <button
                        type="button"
                        className={`${btnSecondary} min-h-[44px] text-red-600 hover:bg-red-50 ${d.is_repaid ? '' : 'col-span-2'}`}
                        disabled={busyId === d.id}
                        onClick={() => void deleteDrawdown(d)}
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {showAddFacility && (
        <AddFacilityModal companyId={companyId} onClose={() => setShowAddFacility(false)} reload={reload} notify={notify} />
      )}

      {editFacility && (
        <EditFacilityModal
          facility={editFacility}
          utilized={utilizedByFacility.get(editFacility.id) ?? 0}
          onClose={() => setEditFacility(null)}
          reload={reload}
          notify={notify}
        />
      )}

      {freezeTarget && (
        <FreezeFacilityModal
          facility={freezeTarget}
          utilized={utilizedByFacility.get(freezeTarget.id) ?? 0}
          onClose={() => setFreezeTarget(null)}
          reload={reload}
          notify={notify}
        />
      )}

      {editDrawdown && (
        <EditDrawdownModal
          drawdown={editDrawdown}
          facilities={facilities}
          transfers={transfersByDrawdown.get(editDrawdown.id) ?? []}
          payables={payables}
          payees={payees}
          categories={categories}
          linkedCategoryId={payables.find((p) => p.drawdown_id === editDrawdown.id)?.category_id ?? null}
          utilizedByFacility={utilizedByFacility}
          hasLinkedPayable={(linkedPayableCount.get(editDrawdown.id) ?? 0) > 0}
          userId={userId}
          onClose={() => setEditDrawdown(null)}
          reload={reload}
          notify={notify}
        />
      )}

      {transfersView && (
        <VendorTransfersModal
          drawdown={transfersView}
          lender={facilityById.get(transfersView.facility_id)?.lender_name ?? '—'}
          currency={facilityById.get(transfersView.facility_id)?.currency}
          transfers={transfersByDrawdown.get(transfersView.id) ?? []}
          payables={payables}
          onClose={() => setTransfersView(null)}
        />
      )}

      {deductionTarget && (
        <DeductionModal
          drawdown={deductionTarget}
          facility={facilityById.get(deductionTarget.facility_id) ?? null}
          hasLinkedPayable={(linkedPayableCount.get(deductionTarget.id) ?? 0) > 0}
          onClose={() => setDeductionTarget(null)}
          reload={reload}
          notify={notify}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Individual Financing (Revolving) tab                                */
/* ------------------------------------------------------------------ */

function TrancheStatusBadge({ status }: { status: TrancheStatus }) {
  return status === 'settled' ? (
    <span className="th-status th-status-done inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
      <CheckCircle2 className="h-3 w-3" /> Settled
    </span>
  ) : (
    <span className="th-status th-status-pending inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
      <CalendarClock className="h-3 w-3" /> Active
    </span>
  );
}

function IndividualFinancingTab({
  companyName,
  companyId,
  canWrite,
  financiers,
  tranches,
  repayments,
  reload,
  notify,
}: {
  companyName: string;
  companyId: string;
  canWrite: boolean;
  financiers: IndividualFinancier[];
  tranches: FundingTranche[];
  repayments: IndividualRepayment[];
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const today = todayISO();
  const finFilters = useColumnFilters();
  const trFilters = useColumnFilters();
  const [finSearch, setFinSearch] = useState('');
  const [trSearch, setTrSearch] = useState('');
  const [histSearch, setHistSearch] = useState('');
  const [showAddFinancier, setShowAddFinancier] = useState(false);
  const [repayTarget, setRepayTarget] = useState<FundingTranche | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Tranche form
  const [financierId, setFinancierId] = useState('');
  const [fundingDate, setFundingDate] = useState(today);
  const [principal, setPrincipal] = useState('');
  const [rateInput, setRateInput] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    finFilters.clearAll();
    trFilters.clearAll();
    setFinancierId('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  const financierById = useMemo(() => new Map(financiers.map((f) => [f.id, f])), [financiers]);
  const summaries = useMemo(() => summarizeFinanciers(financiers, tranches, repayments, today), [financiers, tranches, repayments, today]);
  const summaryById = useMemo(() => new Map(summaries.map((s) => [s.financier.id, s])), [summaries]);
  const repaymentCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of repayments) if (r.tranche_id) m.set(r.tranche_id, (m.get(r.tranche_id) ?? 0) + 1);
    return m;
  }, [repayments]);

  const totalsSAR = useMemo(() => {
    let funded = 0;
    let active = 0;
    let accrued = 0;
    let net = 0;
    for (const s of summaries) {
      const c = s.financier.currency;
      funded += toSAR(s.totalFunded, c);
      active += toSAR(s.activeRemaining, c);
      accrued += toSAR(s.accruedToDate, c);
      net += toSAR(s.netUnpaidProfit, c);
    }
    return { funded, active, accrued, net, activeTranches: tranches.filter((t) => t.status === 'active').length };
  }, [summaries, tranches]);

  const finName = (id: string) => financierById.get(id)?.name ?? '—';
  const curOf = (financierIdArg: string): Currency => financierById.get(financierIdArg)?.currency ?? 'SAR';

  /* Financier summary filters */
  const finCols = useMemo<ColumnDef<FinancierSummary>[]>(
    () => [
      { key: 'financier', label: 'Financier', kind: 'set', get: (s) => s.financier.name },
      { key: 'currency', label: 'Currency', kind: 'set', get: (s) => s.financier.currency },
      { key: 'funded', label: 'Total Funded', kind: 'range', get: (s) => s.totalFunded },
      { key: 'active', label: 'Active Remaining Principal', kind: 'range', get: (s) => s.activeRemaining },
      { key: 'net', label: 'Net Unpaid Profit', kind: 'range', get: (s) => s.netUnpaidProfit },
    ],
    [],
  );
  const fc = useMemo(() => Object.fromEntries(finCols.map((c) => [c.key, c])) as Record<string, ColumnDef<FinancierSummary>>, [finCols]);
  const searchedSummaries = useMemo(() => filterBySearch(summaries, finSearch), [summaries, finSearch]);
  const visibleSummaries = useMemo(
    () => applyColumnFilters(searchedSummaries, finCols, finFilters.state),
    [searchedSummaries, finCols, finFilters.state],
  );

  /* Tranche filters (the "Financier" filter doubles as "click a financier row") */
  const trCols = useMemo<ColumnDef<FundingTranche>[]>(
    () => [
      { key: 'financier', label: 'Financier', kind: 'set', get: (t) => financierById.get(t.financier_id)?.name ?? '—' },
      { key: 'funding', label: 'Funding Date', kind: 'date', get: (t) => t.funding_date },
      { key: 'remaining', label: 'Remaining Principal', kind: 'range', get: (t) => trancheRemaining(t) },
      { key: 'rate', label: 'Rate %', kind: 'range', get: (t) => t.profit_rate },
      { key: 'status', label: 'Status', kind: 'set', get: (t) => (t.status === 'settled' ? 'Settled' : 'Active') },
    ],
    [financierById],
  );
  const tc = useMemo(() => Object.fromEntries(trCols.map((c) => [c.key, c])) as Record<string, ColumnDef<FundingTranche>>, [trCols]);
  const searchedTranches = useMemo(
    () =>
      filterBySearch(tranches, trSearch, (t) => [
        financierById.get(t.financier_id)?.name,
        financierById.get(t.financier_id)?.currency,
        t.status === 'settled' ? 'Settled' : 'Active',
        trancheRemaining(t),
      ]),
    [tranches, trSearch, financierById],
  );
  const visibleTranches = useMemo(
    () =>
      applyColumnFilters(searchedTranches, trCols, trFilters.state).sort((a, b) => {
        if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
        return a.funding_date < b.funding_date ? -1 : a.funding_date > b.funding_date ? 1 : 0;
      }),
    [searchedTranches, trCols, trFilters.state],
  );
  const finFilter = trFilters.state.financier;
  const selectedFinancierName = finFilter && finFilter.kind === 'set' && finFilter.values.length === 1 ? finFilter.values[0] : null;
  const toggleFinancier = (name: string) =>
    trFilters.setCol('financier', selectedFinancierName === name ? undefined : { kind: 'set', values: [name] });

  /* Exports */
  const finHeaders = ['Financier', 'Phone', 'Currency', 'Tranches', 'Active Tranches', 'Total Funded', 'Repaid Principal', 'Active Remaining Principal', 'Total Accrued Profit to Date', 'Repaid Profit', 'Net Unpaid Profit'];
  const finRows = (): Cell[][] =>
    visibleSummaries.map((s) => [
      s.financier.name,
      s.financier.phone,
      s.financier.currency,
      s.trancheCount,
      s.activeCount,
      s.totalFunded,
      s.repaidPrincipal,
      s.activeRemaining,
      s.accruedToDate,
      s.repaidProfit,
      s.netUnpaidProfit,
    ]);
  const sumFin = (fn: (s: FinancierSummary) => number) => sumByCurrency(visibleSummaries.map((s) => ({ amount: fn(s), currency: s.financier.currency })));
  const sarFin = (fn: (s: FinancierSummary) => number) => fmtMoney(visibleSummaries.reduce((a, s) => a + toSAR(fn(s), s.financier.currency), 0), 'SAR');
  const finExcel = () =>
    exportCSV(`Salaba_${fileSlug(companyName)}_Individual_Financiers_${today}.csv`, finHeaders, [
      ...finRows(),
      [],
      [`Summary as of ${today} (SAR equivalent)`],
      ['Active Individual Principal', '', '', '', '', '', '', round2(visibleSummaries.reduce((a, s) => a + toSAR(s.activeRemaining, s.financier.currency), 0))],
      ['Net Accrued Profit (unpaid)', '', '', '', '', '', '', '', '', '', round2(visibleSummaries.reduce((a, s) => a + toSAR(s.netUnpaidProfit, s.financier.currency), 0))],
    ]);
  const finPdf = () => {
    const ok = exportPDF({
      title: 'Individual Financing (Revolving) — Financier Summary',
      company: companyName,
      filters: [...(finSearch.trim() ? [`Search: "${finSearch.trim()}"`] : []), ...filterSummary(finCols, finFilters.state)],
      headers: finHeaders,
      rows: finRows(),
      numericCols: [5, 6, 7, 8, 9, 10],
      summary: [
        {
          title: `Individual Financing (Revolving) — as of ${fmtDate(today)} (SAR equivalent)`,
          cards: [
            { label: 'Total Funded', value: sarFin((s) => s.totalFunded) },
            { label: 'Active Individual Principal', value: sarFin((s) => s.activeRemaining), sub: `${visibleSummaries.reduce((a, s) => a + s.activeCount, 0)} active tranche(s)` },
            { label: 'Total Accrued Profit to Date', value: sarFin((s) => s.accruedToDate), sub: 'Actual/365' },
            { label: 'Repaid Profit', value: sarFin((s) => s.repaidProfit) },
            { label: 'Net Accrued Profit (Unpaid)', value: sarFin((s) => s.netUnpaidProfit), tone: 'bad' },
          ],
        },
      ],
      totals: [
        ['Financiers', String(visibleSummaries.length)],
        ['Total Funded', sumFin((s) => s.totalFunded)],
        ['Active Remaining', sumFin((s) => s.activeRemaining)],
        ['Accrued to Date', sumFin((s) => s.accruedToDate)],
        ['Net Unpaid Profit', sumFin((s) => s.netUnpaidProfit)],
      ],
    });
    if (!ok) notify('Pop-up blocked. Please allow pop-ups for this site to export PDF.', 'error');
  };

  const trHeaders = ['Financier', 'Reference', 'Funding Date', 'Elapsed Days', 'Currency', 'Principal', 'Repaid Principal', 'Remaining Principal', 'Rate %', 'Frozen Profit', 'Accrued Profit', 'Last Calc Date', 'Status', 'Settled At', 'Notes'];
  const trRows = (): Cell[][] =>
    visibleTranches.map((t) => [
      finName(t.financier_id),
      t.reference_code,
      t.funding_date,
      trancheElapsedDays(t, today),
      curOf(t.financier_id),
      round2(t.principal_amount),
      round2(t.repaid_principal),
      trancheRemaining(t),
      t.profit_rate.toFixed(2),
      round2(t.accrued_profit_frozen),
      trancheAccrued(t, today),
      t.last_calc_date,
      t.status === 'settled' ? 'Settled' : 'Active',
      t.settled_at ?? '',
      t.notes,
    ]);
  const sumTr = (fn: (t: FundingTranche) => number) => sumByCurrency(visibleTranches.map((t) => ({ amount: fn(t), currency: curOf(t.financier_id) })));
  const trExcel = () => exportCSV(`Salaba_${fileSlug(companyName)}_Individual_Tranches_${today}.csv`, trHeaders, trRows());
  const trPdf = () => {
    const ok = exportPDF({
      title: 'Individual Financing (Revolving) — Tranches Breakdown',
      company: companyName,
      filters: [...(trSearch.trim() ? [`Search: "${trSearch.trim()}"`] : []), ...filterSummary(trCols, trFilters.state)],
      headers: trHeaders,
      rows: trRows(),
      numericCols: [3, 5, 6, 7, 9, 10],
      totals: [
        ['Tranches', String(visibleTranches.length)],
        ['Principal', sumTr((t) => t.principal_amount)],
        ['Remaining', sumTr((t) => trancheRemaining(t))],
        ['Accrued Profit', sumTr((t) => trancheAccrued(t, today))],
      ],
    });
    if (!ok) notify('Pop-up blocked. Please allow pop-ups for this site to export PDF.', 'error');
  };

  /* Tranche form */
  const formFinancier = financierById.get(financierId) ?? null;
  const formCur = formFinancier?.currency ?? 'SAR';
  const onPickFinancier = (id: string) => {
    setFinancierId(id);
    const f = financierById.get(id);
    if (f && f.default_profit_rate !== null) setRateInput(String(f.default_profit_rate));
  };
  const p = round2(num(principal));
  const r = num(rateInput);
  const dailyProfit = (p * (r / 100)) / INDIVIDUAL_DAY_BASIS;
  const elapsedPreview = fundingDate ? Math.max(0, daysBetween(fundingDate, today)) : 0;

  const submitTranche = async (e: FormEvent) => {
    e.preventDefault();
    if (!formFinancier) {
      notify('Please select a financier.', 'error');
      return;
    }
    if (p <= 0) {
      notify('Principal amount must be greater than zero.', 'error');
      return;
    }
    if (r < 0 || rateInput.trim() === '') {
      notify('Please enter a valid annual profit rate.', 'error');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('individual_funding_tranches').insert({
      financier_id: formFinancier.id,
      company_id: companyId,
      reference_code: reference.trim() || null,
      principal_amount: p,
      repaid_principal: 0,
      profit_rate: r,
      funding_date: fundingDate,
      accrued_profit_frozen: 0,
      last_calc_date: fundingDate,
      status: 'active',
      notes: notes.trim() || null,
    });
    setSaving(false);
    if (error) {
      notify(`Could not record tranche: ${error.message}`, 'error');
      return;
    }
    setPrincipal('');
    setReference('');
    setNotes('');
    await reload();
    notify(`Funding tranche of ${fmtMoney(p, formCur)} recorded for ${formFinancier.name}.`);
  };

  const deleteTranche = async (t: FundingTranche) => {
    if ((repaymentCount.get(t.id) ?? 0) > 0) {
      notify('This tranche has recorded repayments and cannot be deleted.', 'error');
      return;
    }
    if (!window.confirm(`Delete tranche ${t.reference_code || ''} of ${fmtMoney(t.principal_amount, curOf(t.financier_id))} (${finName(t.financier_id)})?`)) return;
    setBusyId(t.id);
    const { error } = await supabase.from('individual_funding_tranches').delete().eq('id', t.id);
    setBusyId(null);
    if (error) {
      notify(`Could not delete tranche: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Tranche deleted.');
  };

  const deleteFinancier = async (f: IndividualFinancier) => {
    if (tranches.some((t) => t.financier_id === f.id) || repayments.some((x) => x.financier_id === f.id)) {
      notify('This financier has tranches or repayments and cannot be deleted.', 'error');
      return;
    }
    if (!window.confirm(`Delete financier "${f.name}"?`)) return;
    setBusyId(f.id);
    const { error } = await supabase.from('individual_financiers').delete().eq('id', f.id);
    setBusyId(null);
    if (error) {
      notify(`Could not delete financier: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Financier deleted.');
  };

  const historyAll = useMemo(
    () => [...repayments].sort((a, b) => (a.repayment_date < b.repayment_date ? 1 : a.repayment_date > b.repayment_date ? -1 : 0)),
    [repayments],
  );
  const trancheById = useMemo(() => new Map(tranches.map((t) => [t.id, t])), [tranches]);
  const history = useMemo(
    () =>
      filterBySearch(historyAll, histSearch, (x) => [
        finName(x.financier_id),
        x.tranche_id ? trancheById.get(x.tranche_id)?.reference_code : '',
        x.repayment_type === 'principal' ? 'Principal' : 'Profit',
        curOf(x.financier_id),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [historyAll, histSearch, trancheById, financierById],
  );

  return (
    <div className="space-y-6">
      {/* Headline strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Total Funded', value: totalsSAR.funded, tone: 'text-slate-800' },
          { label: 'Active Individual Principal', value: totalsSAR.active, tone: 'text-indigo-700', sub: `${totalsSAR.activeTranches} active tranche(s)` },
          { label: 'Total Accrued Profit to Date', value: totalsSAR.accrued, tone: 'text-slate-800' },
          { label: 'Net Accrued Profit (Unpaid)', value: totalsSAR.net, tone: totalsSAR.net > 0 ? 'text-amber-700' : 'text-emerald-700' },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k.label}</p>
            <p className={`mt-1 break-words text-base font-bold sm:text-lg ${k.tone}`}>{fmtMoney(k.value, 'SAR')}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">{k.sub ?? 'SAR equivalent'}</p>
          </div>
        ))}
      </div>

      {/* Financier summary */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <Users className="h-4 w-4 text-emerald-600" /> Financier Summary <span className="text-slate-400">({visibleSummaries.length})</span>
          </h2>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <ExportButtons onExcel={finExcel} onPdf={finPdf} count={visibleSummaries.length} />
            {canWrite && (
              <button type="button" className={btnPrimary} onClick={() => setShowAddFinancier(true)}>
                <Plus className="h-4 w-4" /> Add Financier
              </button>
            )}
          </div>
        </div>
        <TableSearchBar value={finSearch} onChange={setFinSearch} placeholder="Search financier, phone, amount, notes…" shown={visibleSummaries.length} total={summaries.length} />
        <FilterChipsBar
          cols={finCols}
          filters={finFilters}
          extras={searchChipFor(finSearch, () => setFinSearch(''))}
          onClearAll={() => {
            finFilters.clearAll();
            setFinSearch('');
          }}
        />
        <MobileFilterBar cols={finCols} rows={searchedSummaries} filters={finFilters} />
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <FilterTh label="Financier" col={fc.financier} rows={searchedSummaries} filters={finFilters} />
                <FilterTh label="Currency" col={fc.currency} rows={searchedSummaries} filters={finFilters} />
                <th className="px-4 py-3 text-right">Tranches</th>
                <FilterTh label="Total Funded" col={fc.funded} rows={searchedSummaries} filters={finFilters} align="right" />
                <th className="px-4 py-3 text-right">Repaid Principal</th>
                <FilterTh label="Active Remaining Principal" col={fc.active} rows={searchedSummaries} filters={finFilters} align="right" />
                <th className="px-4 py-3 text-right">Total Accrued Profit</th>
                <th className="px-4 py-3 text-right">Repaid Profit</th>
                <FilterTh label="Net Unpaid Profit" col={fc.net} rows={searchedSummaries} filters={finFilters} align="right" />
                {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleSummaries.length === 0 ? (
                <EmptyRow colSpan={canWrite ? 10 : 9} text={financiers.length === 0 ? 'No individual financiers yet.' : 'No financiers match the filters.'} />
              ) : (
                visibleSummaries.map((s) => {
                  const c = s.financier.currency;
                  const selected = selectedFinancierName === s.financier.name;
                  return (
                    <tr
                      key={s.financier.id}
                      onClick={() => toggleFinancier(s.financier.name)}
                      className={`cursor-pointer transition ${selected ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}
                      title="Click to filter the tranches below"
                    >
                      <td className="px-4 py-3 font-medium">
                        {s.financier.name}
                        {s.financier.phone && <p className="text-xs font-normal text-slate-400">{s.financier.phone}</p>}
                      </td>
                      <td className="px-4 py-3">{c}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {s.trancheCount}
                        {s.activeCount > 0 && <span className="ml-1 text-xs text-amber-700">({s.activeCount} active)</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(s.totalFunded, c)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-emerald-700">{fmtMoney(s.repaidPrincipal, c)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">{fmtMoney(s.activeRemaining, c)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(s.accruedToDate, c)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-emerald-700">{fmtMoney(s.repaidProfit, c)}</td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${s.netUnpaidProfit > 0 ? 'text-amber-700' : 'text-slate-500'}`}>
                        {fmtMoney(s.netUnpaidProfit, c)}
                      </td>
                      {canWrite && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <button
                            type="button"
                            className={btnDangerGhost}
                            disabled={busyId === s.financier.id || s.trancheCount > 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              void deleteFinancier(s.financier);
                            }}
                            title={s.trancheCount > 0 ? 'Financier has tranches' : 'Delete financier'}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {/* Mobile: financier cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {visibleSummaries.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-400">{financiers.length === 0 ? 'No individual financiers yet.' : 'No financiers match the filters.'}</p>
          ) : (
            visibleSummaries.map((s) => {
              const c = s.financier.currency;
              const selected = selectedFinancierName === s.financier.name;
              return (
                <div
                  key={s.financier.id}
                  onClick={() => toggleFinancier(s.financier.name)}
                  className={`space-y-3 px-4 py-4 ${selected ? 'bg-emerald-50' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-base font-semibold text-slate-800">{s.financier.name}</p>
                      <p className="text-xs text-slate-500">
                        {c} · {s.trancheCount} tranche(s){s.financier.phone ? ` · ${s.financier.phone}` : ''}
                      </p>
                    </div>
                    {s.activeCount > 0 && (
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">{s.activeCount} active</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <MiniStat label="Total Funded" value={fmtMoney(s.totalFunded, c)} />
                    <MiniStat label="Repaid Principal" value={fmtMoney(s.repaidPrincipal, c)} tone="green" />
                    <MiniStat label="Active Remaining" value={fmtMoney(s.activeRemaining, c)} tone="strong" />
                    <MiniStat label="Accrued to Date" value={fmtMoney(s.accruedToDate, c)} />
                    <MiniStat label="Repaid Profit" value={fmtMoney(s.repaidProfit, c)} tone="green" />
                    <MiniStat label="Net Unpaid Profit" value={fmtMoney(s.netUnpaidProfit, c)} tone={s.netUnpaidProfit > 0 ? 'amber' : undefined} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Record funding tranche */}
      {canWrite && (
        <form onSubmit={submitTranche} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
              <Calculator className="h-4 w-4 text-emerald-600" /> Record New Funding Tranche
            </h2>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
              Revolving · No fixed maturity · Actual/365
            </span>
          </div>
          {financiers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">
              Add a financier first, then record funding tranches against them.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-6">
              <div className="lg:col-span-2">
                <label className={labelCls}>Financier</label>
                <select className={inputCls} value={financierId} onChange={(e) => onPickFinancier(e.target.value)} required>
                  <option value="">— Select financier —</option>
                  {financiers.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.currency})
                    </option>
                  ))}
                </select>
                {formFinancier && summaryById.get(formFinancier.id) && (
                  <p className="mt-1 text-xs text-slate-500">
                    Active principal: {fmtMoney(summaryById.get(formFinancier.id)?.activeRemaining ?? 0, formCur)}
                  </p>
                )}
              </div>
              <div>
                <label className={labelCls}>Funding Date</label>
                <input type="date" className={inputCls} value={fundingDate} onChange={(e) => setFundingDate(e.target.value)} required />
              </div>
              <div>
                <label className={labelCls}>Principal Amount</label>
                <input type="number" min="0" step="0.01" className={inputCls} value={principal} onChange={(e) => setPrincipal(e.target.value)} placeholder="0.00" required />
              </div>
              <div>
                <label className={labelCls}>Annual Profit Rate (%)</label>
                <input type="number" min="0" step="0.0001" className={inputCls} value={rateInput} onChange={(e) => setRateInput(e.target.value)} placeholder="e.g. 10" required />
              </div>
              <div>
                <label className={labelCls}>Reference</label>
                <input className={inputCls} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. IND-2026-014" />
              </div>

              <div className="md:col-span-3 lg:col-span-6">
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 sm:grid-cols-4">
                  <CalcCell label="Daily Profit" value={fmtMoney(round2(dailyProfit), formCur)} auto />
                  <CalcCell label="Profit / 30 Days" value={fmtMoney(round2(dailyProfit * 30), formCur)} auto />
                  <CalcCell label="Profit / Year" value={fmtMoney(round2(dailyProfit * INDIVIDUAL_DAY_BASIS), formCur)} auto />
                  <CalcCell label={`Accrued to Today (${elapsedPreview}d)`} value={fmtMoney(round2(dailyProfit * elapsedPreview), formCur)} auto strong />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Accrued Profit = Frozen Profit + Remaining Principal × (Rate ÷ 100) × (Elapsed Days ÷ 365). Each principal repayment freezes the profit
                  accrued up to its date, then accrual continues on the reduced principal.
                </p>
              </div>

              <div className="md:col-span-2 lg:col-span-5">
                <label className={labelCls}>Notes</label>
                <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
              </div>
              <div className="flex items-end">
                <button type="submit" className={`${btnPrimary} w-full`} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  Add Tranche
                </button>
              </div>
            </div>
          )}
        </form>
      )}

      {/* Tranches breakdown */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-700">
            <Layers className="h-4 w-4 text-emerald-600" /> Tranches Breakdown
            {selectedFinancierName && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">{selectedFinancierName}</span>
            )}
            <span className="text-slate-400">({visibleTranches.length})</span>
          </h2>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <ExportButtons onExcel={trExcel} onPdf={trPdf} count={visibleTranches.length} />
          </div>
        </div>
        <TableSearchBar value={trSearch} onChange={setTrSearch} placeholder="Search tranche ref, financier, amount, date…" shown={visibleTranches.length} total={tranches.length} />
        <FilterChipsBar
          cols={trCols}
          filters={trFilters}
          extras={searchChipFor(trSearch, () => setTrSearch(''))}
          onClearAll={() => {
            trFilters.clearAll();
            setTrSearch('');
          }}
        />
        <MobileFilterBar cols={trCols} rows={searchedTranches} filters={trFilters} />
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <FilterTh label="Financier" col={tc.financier} rows={searchedTranches} filters={trFilters} />
                <FilterTh label="Funding Date" col={tc.funding} rows={searchedTranches} filters={trFilters} />
                <th className="px-4 py-3 text-right">Elapsed Days</th>
                <th className="px-4 py-3 text-right">Principal</th>
                <FilterTh label="Remaining Principal" col={tc.remaining} rows={searchedTranches} filters={trFilters} align="right" />
                <FilterTh label="Rate %" col={tc.rate} rows={searchedTranches} filters={trFilters} align="right" />
                <th className="px-4 py-3 text-right">Accrued Profit</th>
                <FilterTh label="Status" col={tc.status} rows={searchedTranches} filters={trFilters} />
                {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleTranches.length === 0 ? (
                <EmptyRow colSpan={canWrite ? 9 : 8} text={tranches.length === 0 ? 'No funding tranches yet.' : 'No tranches match the filters.'} />
              ) : (
                visibleTranches.map((t) => {
                  const c = curOf(t.financier_id);
                  const remaining = trancheRemaining(t);
                  const progress = t.principal_amount > 0 ? Math.min(100, (t.repaid_principal / t.principal_amount) * 100) : 0;
                  return (
                    <tr key={t.id} className={`hover:bg-slate-50 ${t.status === 'settled' ? 'text-slate-400' : ''}`}>
                      <td className="whitespace-nowrap px-4 py-3 font-medium" title={t.notes || undefined}>
                        {finName(t.financier_id)}
                        {t.reference_code && (
                          <div className="mt-0.5 max-w-[180px]">
                            <BankRefBadge refNo={t.reference_code} />
                          </div>
                        )}
                        {t.notes && <p className="max-w-[180px] truncate text-xs font-normal text-slate-400">{t.notes}</p>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {fmtDate(t.funding_date)}
                        {t.status === 'settled' && t.settled_at && <p className="text-xs">Settled {fmtDate(t.settled_at)}</p>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{trancheElapsedDays(t, today)} days</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {fmtMoney(t.principal_amount, c)}
                        <div className="ml-auto mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                        </div>
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${remaining > 0 ? 'text-slate-800' : ''}`}>{fmtMoney(remaining, c)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{t.profit_rate.toFixed(2)}%</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-amber-700" title={`Frozen: ${fmtMoney(t.accrued_profit_frozen, c)} · Since ${fmtDate(t.last_calc_date)}`}>
                        {fmtMoney(trancheAccrued(t, today), c)}
                        {t.accrued_profit_frozen > 0 && <p className="text-[11px] text-slate-400">incl. frozen {fmtMoney(t.accrued_profit_frozen, c)}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <TrancheStatusBadge status={t.status} />
                      </td>
                      {canWrite && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={busyId === t.id}
                              onClick={() => setRepayTarget(t)}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <Banknote className="h-3.5 w-3.5" /> Record Repayment
                            </button>
                            <button
                              type="button"
                              className={btnDangerGhost}
                              disabled={busyId === t.id || (repaymentCount.get(t.id) ?? 0) > 0}
                              onClick={() => void deleteTranche(t)}
                              title={(repaymentCount.get(t.id) ?? 0) > 0 ? 'Tranche has repayments' : 'Delete tranche'}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {/* Mobile: tranche cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {visibleTranches.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-400">No tranches to display.</p>
          ) : (
            visibleTranches.map((t) => {
              const c = curOf(t.financier_id);
              const remaining = trancheRemaining(t);
              return (
                <div key={t.id} className={`space-y-3 px-4 py-4 ${t.status === 'settled' ? 'opacity-70' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-base font-semibold text-slate-800">{finName(t.financier_id)}</p>
                      {t.reference_code && (
                        <div className="mt-0.5">
                          <BankRefBadge refNo={t.reference_code} />
                        </div>
                      )}
                      <p className="mt-0.5 text-xs text-slate-500">
                        Funded {fmtDate(t.funding_date)} · {trancheElapsedDays(t, today)} days
                      </p>
                    </div>
                    <TrancheStatusBadge status={t.status} />
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <MiniStat label="Principal" value={fmtMoney(t.principal_amount, c)} />
                    <MiniStat label="Remaining" value={fmtMoney(remaining, c)} tone="strong" />
                    <MiniStat label="Rate" value={`${t.profit_rate.toFixed(2)}%`} />
                    <MiniStat label="Accrued Profit" value={fmtMoney(trancheAccrued(t, today), c)} tone="amber" />
                  </div>
                  {canWrite && (
                    <div className="grid grid-cols-[1fr_auto] gap-2">
                      <button type="button" className={`${btnPrimary} min-h-[44px] w-full`} disabled={busyId === t.id} onClick={() => setRepayTarget(t)}>
                        <Banknote className="h-4 w-4" /> Record Repayment
                      </button>
                      <button
                        type="button"
                        className={`${btnSecondary} min-h-[44px]`}
                        disabled={busyId === t.id || (repaymentCount.get(t.id) ?? 0) > 0}
                        onClick={() => void deleteTranche(t)}
                        title="Delete tranche"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Repayment history */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <RotateCcw className="h-4 w-4 text-emerald-600" /> Individual Repayments History <span className="text-slate-400">({history.length})</span>
          </h2>
          <ExportButtons
            count={history.length}
            onExcel={() =>
              exportCSV(
                `Salaba_${fileSlug(companyName)}_Individual_Repayments_${today}.csv`,
                ['Date', 'Financier', 'Tranche Ref', 'Type', 'Currency', 'Amount', 'Notes'],
                history.map((x) => [
                  x.repayment_date,
                  finName(x.financier_id),
                  x.tranche_id ? trancheById.get(x.tranche_id)?.reference_code ?? '' : '',
                  x.repayment_type === 'principal' ? 'Principal' : 'Profit',
                  curOf(x.financier_id),
                  round2(x.amount),
                  x.notes,
                ]),
              )
            }
            onPdf={() => {
              const ok = exportPDF({
                title: 'Individual Financing — Repayments History',
                company: companyName,
                filters: histSearch.trim() ? [`Search: "${histSearch.trim()}"`] : [],
                headers: ['Date', 'Financier', 'Tranche Ref', 'Type', 'Currency', 'Amount', 'Notes'],
                rows: history.map((x) => [
                  x.repayment_date,
                  finName(x.financier_id),
                  x.tranche_id ? trancheById.get(x.tranche_id)?.reference_code ?? '' : '',
                  x.repayment_type === 'principal' ? 'Principal' : 'Profit',
                  curOf(x.financier_id),
                  round2(x.amount),
                  x.notes,
                ]),
                numericCols: [5],
                totals: [
                  ['Principal Repaid', sumByCurrency(history.filter((x) => x.repayment_type === 'principal').map((x) => ({ amount: x.amount, currency: curOf(x.financier_id) })))],
                  ['Profit Repaid', sumByCurrency(history.filter((x) => x.repayment_type === 'profit').map((x) => ({ amount: x.amount, currency: curOf(x.financier_id) })))],
                ],
              });
              if (!ok) notify('Pop-up blocked. Please allow pop-ups for this site to export PDF.', 'error');
            }}
          />
        </div>
        <TableSearchBar value={histSearch} onChange={setHistSearch} placeholder="Search tranche ref, financier, amount, notes…" shown={history.length} total={historyAll.length} />
        <div className="max-h-80 overflow-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="sticky top-0 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Financier</th>
                <th className="px-4 py-3">Tranche</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.length === 0 ? (
                <EmptyRow colSpan={5} text={histSearch.trim() ? 'No repayments match your search.' : 'No repayments recorded yet.'} />
              ) : (
                history.map((x) => {
                  const tr = x.tranche_id ? trancheById.get(x.tranche_id) : undefined;
                  return (
                    <tr key={x.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-2.5">{fmtDate(x.repayment_date)}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-medium" title={x.notes || undefined}>
                        {finName(x.financier_id)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-500">
                        {tr ? tr.reference_code || `${fmtDate(tr.funding_date)} · ${fmtMoney(tr.principal_amount, curOf(tr.financier_id))}` : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            x.repayment_type === 'principal' ? 'bg-sky-100 text-sky-700' : 'bg-violet-100 text-violet-700'
                          }`}
                        >
                          {x.repayment_type === 'principal' ? 'Principal' : 'Profit'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold">{fmtMoney(x.amount, curOf(x.financier_id))}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAddFinancier && <AddFinancierModal companyId={companyId} onClose={() => setShowAddFinancier(false)} reload={reload} notify={notify} />}
      {repayTarget && (
        <IndividualRepaymentModal
          tranche={repayTarget}
          financier={financierById.get(repayTarget.financier_id) ?? null}
          summary={summaryById.get(repayTarget.financier_id) ?? null}
          companyId={companyId}
          onClose={() => setRepayTarget(null)}
          reload={reload}
          notify={notify}
        />
      )}
    </div>
  );
}

function AddFinancierModal({
  companyId,
  onClose,
  reload,
  notify,
}: {
  companyId: string;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [rate, setRate] = useState('');
  const [currency, setCurrency] = useState<Currency>('SAR');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      notify('Financier name is required.', 'error');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('individual_financiers').insert({
      company_id: companyId,
      name: name.trim(),
      phone: phone.trim() || null,
      default_profit_rate: rate.trim() === '' ? null : num(rate),
      currency,
      notes: notes.trim() || null,
    });
    setBusy(false);
    if (error) {
      notify(`Could not add financier: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Financier added.');
    onClose();
  };

  return (
    <Modal title="Add Individual Financier" icon={<Users className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Financier Name</label>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Phone</label>
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Optional" />
          </div>
          <div>
            <label className={labelCls}>Currency</label>
            <select className={inputCls} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls}>Default Annual Profit Rate (%)</label>
          <input type="number" min="0" step="0.0001" className={inputCls} value={rate} onChange={(e) => setRate(e.target.value)} placeholder="e.g. 10" />
          <p className="mt-1 text-[11px] text-slate-500">Pre-fills the rate when recording a new tranche; each tranche keeps its own rate.</p>
        </div>
        <div>
          <label className={labelCls}>Notes</label>
          <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Save Financier
          </button>
        </div>
      </form>
    </Modal>
  );
}

function IndividualRepaymentModal({
  tranche,
  financier,
  summary,
  companyId,
  onClose,
  reload,
  notify,
}: {
  tranche: FundingTranche;
  financier: IndividualFinancier | null;
  summary: FinancierSummary | null;
  companyId: string;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const c = financier?.currency ?? 'SAR';
  const remaining = trancheRemaining(tranche);
  const [type, setType] = useState<IndividualRepaymentType>(remaining > 0 ? 'principal' : 'profit');
  const [date, setDate] = useState(() => (todayISO() < tranche.last_calc_date ? tranche.last_calc_date : todayISO()));
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const value = round2(num(amount));
  const dateOk = date >= tranche.last_calc_date;
  const preview = type === 'principal' && dateOk ? applyPrincipalRepayment(tranche, Math.min(value, remaining), date) : null;
  const freezeNow = preview ? round2(preview.accrued_profit_frozen - tranche.accrued_profit_frozen) : 0;
  const netUnpaid = summary?.netUnpaidProfit ?? 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (value <= 0) {
      notify('Repayment amount must be greater than zero.', 'error');
      return;
    }
    if (!date) {
      notify('Please choose a repayment date.', 'error');
      return;
    }
    if (type === 'principal') {
      if (tranche.status === 'settled' || remaining <= 0) {
        notify('This tranche is already settled.', 'error');
        return;
      }
      if (!dateOk) {
        notify(`Repayment date cannot be earlier than the last calculation date (${fmtDate(tranche.last_calc_date)}).`, 'error');
        return;
      }
      if (value > remaining + 0.005) {
        notify(`Amount exceeds the remaining principal (${fmtMoney(remaining, c)}).`, 'error');
        return;
      }
    } else if (value > netUnpaid + 0.005) {
      if (!window.confirm(`This profit payment exceeds the financier's net unpaid profit (${fmtMoney(netUnpaid, c)}). Record it anyway?`)) return;
    }

    setBusy(true);
    const { data: inserted, error: insErr } = await supabase
      .from('individual_repayments')
      .insert({
        financier_id: tranche.financier_id,
        tranche_id: tranche.id,
        company_id: companyId,
        repayment_type: type,
        amount: value,
        repayment_date: date,
        notes: notes.trim() || null,
      })
      .select('id')
      .single();
    if (insErr) {
      setBusy(false);
      notify(`Could not record repayment: ${insErr.message}`, 'error');
      return;
    }

    if (type === 'principal') {
      const next = applyPrincipalRepayment(tranche, value, date);
      const { error: upErr } = await supabase.from('individual_funding_tranches').update(next).eq('id', tranche.id);
      if (upErr) {
        // Best-effort rollback so the repayment log and the tranche stay consistent.
        const insertedId = (inserted as Row | null)?.id;
        if (insertedId !== undefined && insertedId !== null) await supabase.from('individual_repayments').delete().eq('id', String(insertedId));
        setBusy(false);
        notify(`Could not update tranche: ${upErr.message}`, 'error');
        return;
      }
      setBusy(false);
      await reload();
      notify(
        next.status === 'settled'
          ? `Principal repaid in full — tranche settled on ${fmtDate(date)}. Frozen profit: ${fmtMoney(next.accrued_profit_frozen, c)}.`
          : `Principal repayment of ${fmtMoney(value, c)} recorded. Profit frozen to ${fmtDate(date)}.`,
      );
    } else {
      setBusy(false);
      await reload();
      notify(`Profit repayment of ${fmtMoney(value, c)} recorded for ${financier?.name ?? 'financier'}.`);
    }
    onClose();
  };

  return (
    <Modal title="Record Repayment" icon={<Banknote className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-3 text-sm">
          <p className="font-semibold text-slate-800">
            {financier?.name ?? '—'}
            {tranche.reference_code ? <span className="ml-2 text-xs font-normal text-slate-500">{tranche.reference_code}</span> : null}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <MiniStat label="Remaining Principal" value={fmtMoney(remaining, c)} tone="strong" />
            <MiniStat label="Rate" value={`${tranche.profit_rate.toFixed(2)}%`} />
            <MiniStat label="Tranche Accrued Profit" value={fmtMoney(trancheAccrued(tranche), c)} tone="amber" />
            <MiniStat label="Financier Net Unpaid Profit" value={fmtMoney(netUnpaid, c)} tone={netUnpaid > 0 ? 'amber' : undefined} />
          </div>
        </div>

        <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            disabled={remaining <= 0}
            onClick={() => setType('principal')}
            className={`rounded-md px-3 py-2 transition disabled:opacity-40 ${type === 'principal' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
          >
            Principal
          </button>
          <button
            type="button"
            onClick={() => setType('profit')}
            className={`rounded-md px-3 py-2 transition ${type === 'profit' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
          >
            Profit
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Repayment Date</label>
            <input
              type="date"
              className={inputCls}
              value={date}
              min={type === 'principal' ? tranche.last_calc_date : undefined}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Amount ({c})</label>
            <input type="number" min="0" step="0.01" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" required />
            {type === 'principal' && remaining > 0 && (
              <button type="button" className="mt-1 text-xs font-semibold text-emerald-700 hover:underline" onClick={() => setAmount(String(remaining))}>
                Full remaining ({fmtMoney(remaining, c)})
              </button>
            )}
            {type === 'profit' && netUnpaid > 0 && (
              <button type="button" className="mt-1 text-xs font-semibold text-emerald-700 hover:underline" onClick={() => setAmount(String(netUnpaid))}>
                Full net unpaid ({fmtMoney(netUnpaid, c)})
              </button>
            )}
          </div>
        </div>
        <div>
          <label className={labelCls}>Notes</label>
          <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
        </div>

        {type === 'principal' ? (
          preview ? (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
              <CalcCell label="Profit Frozen Now" value={fmtMoney(freezeNow, c)} auto />
              <CalcCell label="Total Frozen After" value={fmtMoney(preview.accrued_profit_frozen, c)} auto />
              <CalcCell label="Remaining After" value={fmtMoney(round2(Math.max(0, tranche.principal_amount - preview.repaid_principal)), c)} auto strong />
              <CalcCell label="Status After" value={preview.status === 'settled' ? 'Settled' : 'Active'} auto />
            </div>
          ) : (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              Repayment date must be on or after the last calculation date ({fmtDate(tranche.last_calc_date)}).
            </p>
          )
        ) : (
          <p className="rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-800">
            Profit repayments reduce the financier&apos;s net unpaid accrued profit only; the principal is not affected.
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Save Repayment
          </button>
        </div>
      </form>
    </Modal>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: 'green' | 'red' | 'amber' | 'strong' }) {
  const toneCls =
    tone === 'green'
      ? 'text-emerald-700'
      : tone === 'red'
        ? 'text-red-600'
        : tone === 'amber'
          ? 'text-amber-700'
          : tone === 'strong'
            ? 'font-bold text-slate-900'
            : 'text-slate-800';
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`break-words font-semibold ${toneCls}`}>{value}</p>
    </div>
  );
}

function CalcCell({
  label,
  value,
  auto = false,
  strong = false,
  danger = false,
}: {
  label: string;
  value: string;
  auto?: boolean;
  strong?: boolean;
  danger?: boolean;
}) {
  return (
    <div>
      <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
        {auto && <span className="rounded bg-emerald-100 px-1 text-[9px] font-bold text-emerald-700">AUTO</span>}
      </p>
      <p className={`text-sm ${strong ? 'font-bold' : 'font-semibold'} ${danger ? 'text-red-600' : 'text-slate-800'}`}>{value}</p>
    </div>
  );
}

/* Partial repayment / deduction against a facility drawdown */
function DeductionModal({
  drawdown,
  facility,
  hasLinkedPayable,
  onClose,
  reload,
  notify,
}: {
  drawdown: Drawdown;
  facility: Facility | null;
  hasLinkedPayable: boolean;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const c = facility?.currency;
  const remaining = drawdownRemaining(drawdown);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const value = round2(num(amount));
  const newRepaid = round2(Math.min(drawdown.repayment_amount, drawdown.repaid_amount + value));
  const willClose = newRepaid >= drawdown.repayment_amount - 0.005;
  const releaseNow = round2(
    drawdownUtilized(drawdown) - drawdownUtilized({ ...drawdown, repaid_amount: newRepaid, is_repaid: willClose }),
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (value <= 0) {
      notify('Deduction amount must be greater than zero.', 'error');
      return;
    }
    if (value > remaining + 0.005) {
      notify(`Deduction exceeds the remaining balance (${fmtMoney(remaining, c)}).`, 'error');
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from('facility_drawdowns')
      .update({ repaid_amount: newRepaid, is_repaid: willClose })
      .eq('id', drawdown.id);
    if (error) {
      setBusy(false);
      notify(`Could not record deduction: ${error.message}`, 'error');
      return;
    }
    // Keep the linked unified-schedule row in step with the drawdown.
    if (hasLinkedPayable) {
      const { error: pErr } = await supabase
        .from('payables')
        .update({ paid_amount: newRepaid, status: computeStatus(drawdown.repayment_amount, newRepaid) })
        .eq('drawdown_id', drawdown.id);
      if (pErr) notify(`Deduction recorded, but the linked payment could not be updated: ${pErr.message}`, 'error');
    }
    setBusy(false);
    await reload();
    notify(
      willClose
        ? 'Drawdown fully repaid — principal released to the facility limit.'
        : `Deduction recorded. ${fmtMoney(releaseNow, c)} of principal released to the facility limit.`,
    );
    onClose();
  };

  return (
    <Modal title="Record Deduction / Partial Repay" icon={<Banknote className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Lender</span>
            <BankBadge name={facility?.lender_name ?? '—'} logoUrl={facility?.logo_url} nameClassName="font-semibold" />
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Repayment Date</span>
            <span>{fmtDate(drawdown.repayment_date)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Principal</span>
            <span>{fmtMoney(drawdown.principal_amount, c)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Repayment Value</span>
            <span>{fmtMoney(drawdown.repayment_amount, c)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Paid So Far</span>
            <span>{fmtMoney(drawdown.repaid_amount, c)}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2">
            <span className="font-semibold text-slate-600">Remaining Balance</span>
            <span className="font-bold text-slate-800">{fmtMoney(remaining, c)}</span>
          </div>
        </div>

        <div>
          <label className={labelCls}>Deduction Amount{c ? ` (${c})` : ''}</label>
          <div className="flex gap-2">
            <input
              type="number"
              min="0.01"
              step="0.01"
              max={remaining}
              className={inputCls}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
              autoFocus
            />
            <button type="button" className={btnSecondary} onClick={() => setAmount(String(remaining))}>
              Full
            </button>
          </div>
          {value > 0 && value <= remaining + 0.005 && (
            <p className="mt-1 text-xs text-slate-500">
              After this deduction: remaining {fmtMoney(round2(drawdown.repayment_amount - newRepaid), c)} · principal released{' '}
              {fmtMoney(releaseNow, c)}
              {willClose && ' · drawdown will be closed as Repaid'}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Record Deduction
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Facility freeze (contract under renewal / review)                   */
/* ------------------------------------------------------------------ */

function FrozenBadge({ facility }: { facility: Facility }) {
  const since = facility.frozen_at ? fmtDate(facility.frozen_at.slice(0, 10)) : null;
  const tip = [FROZEN_LABEL, facility.freeze_reason, since ? `Since ${since}` : null].filter(Boolean).join(' — ');
  return (
    <div className="mt-1.5 space-y-0.5" title={tip}>
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-300 bg-sky-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-sky-800">
        <Lock className="h-3 w-3" /> {FROZEN_LABEL}
      </span>
      {(facility.freeze_reason || since) && (
        <p className="break-words text-[11px] text-sky-700">
          {facility.freeze_reason}
          {facility.freeze_reason && since ? ' · ' : ''}
          {since ? `since ${since}` : ''}
        </p>
      )}
    </div>
  );
}

function FreezeToggleButton({
  facility,
  busy,
  compact = false,
  onFreeze,
  onUnfreeze,
}: {
  facility: Facility;
  busy: boolean;
  compact?: boolean;
  onFreeze: () => void;
  onUnfreeze: () => void;
}) {
  const frozen = facility.is_frozen;
  const icon = busy ? <Loader2 className="h-4 w-4 animate-spin" /> : frozen ? <LockOpen className="h-4 w-4" /> : <Snowflake className="h-4 w-4" />;
  const label = frozen ? 'Unfreeze' : 'Freeze';
  const handle = (e: ReactMouseEvent) => {
    e.stopPropagation();
    if (frozen) onUnfreeze();
    else onFreeze();
  };
  if (compact) {
    return (
      <button
        type="button"
        disabled={busy}
        className={`mr-1 inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold transition disabled:opacity-50 ${
          frozen ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
        }`}
        title={frozen ? 'Unfreeze facility — restore its unused limit to liquidity' : 'Freeze facility — exclude its unused limit and block new drawdowns'}
        onClick={handle}
      >
        {icon} {label}
      </button>
    );
  }
  return (
    <button type="button" disabled={busy} className={`${btnSecondary} min-h-[44px] w-full`} onClick={handle}>
      {icon} {label}
    </button>
  );
}

function FreezeFacilityModal({
  facility,
  utilized,
  onClose,
  reload,
  notify,
}: {
  facility: Facility;
  utilized: number;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const [reason, setReason] = useState('Facility contract renewal in progress');
  const [busy, setBusy] = useState(false);
  const unused = Math.max(0, facility.total_limit - utilized);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const r = reason.trim();
    if (!r) {
      notify('Please enter a freeze reason.', 'error');
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from('credit_facilities')
      .update({ is_frozen: true, freeze_reason: r, frozen_at: new Date().toISOString() })
      .eq('id', facility.id);
    setBusy(false);
    if (error) {
      notify(`Could not freeze facility: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify(`${facility.lender_name} frozen — ${fmtMoney(unused, facility.currency)} excluded from available liquidity.`);
    onClose();
  };

  return (
    <Modal title={`Freeze Facility — ${facility.lender_name}`} icon={<Snowflake className="h-5 w-5 text-sky-600" />} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-800">
          While frozen, the unused limit ({fmtMoney(unused, facility.currency)}) is excluded from Available Credit and the liquidity
          surplus/shortfall, and no new drawdowns can be recorded. Existing active drawdowns ({fmtMoney(utilized, facility.currency)}) keep
          being tracked normally.
        </div>
        <div>
          <label className={labelCls}>Freeze Reason</label>
          <input
            className={inputCls}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Facility contract renewal in progress"
            maxLength={300}
            autoFocus
            required
          />
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            Freeze Facility
          </button>
        </div>
      </form>
    </Modal>
  );
}

function EditFacilityModal({
  facility,
  utilized,
  onClose,
  reload,
  notify,
}: {
  facility: Facility;
  utilized: number;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const [lender, setLender] = useState(facility.lender_name);
  const [logoUrl, setLogoUrl] = useState(facility.logo_url ?? '');
  const [limit, setLimit] = useState(String(facility.total_limit));
  const [fee, setFee] = useState(String(facility.admin_fee_rate));
  const [currency, setCurrency] = useState<Currency>(facility.currency);
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const totalLimit = round2(num(limit));
    if (!lender.trim() || totalLimit <= 0) {
      notify('Lender name and a positive limit are required.', 'error');
      return;
    }
    if (num(fee) < 0) {
      notify('Admin fee rate cannot be negative.', 'error');
      return;
    }
    if (logoUrl.trim() && !safeLogoUrl(logoUrl)) {
      notify('Bank Logo URL must be a full http(s):// link (or leave it empty).', 'error');
      return;
    }
    if (totalLimit < utilized - 0.005) {
      const proceed = window.confirm(
        `The new limit (${fmtMoney(totalLimit, currency)}) is below the active utilized amount (${fmtMoney(utilized, facility.currency)}). Save anyway?`,
      );
      if (!proceed) return;
    }
    if (currency !== facility.currency && utilized > 0) {
      const proceed = window.confirm(
        'Changing the currency does not convert existing drawdown amounts. Linked repayments will be re-labelled on their next edit. Continue?',
      );
      if (!proceed) return;
    }
    setBusy(true);
    const { error } = await supabase
      .from('credit_facilities')
      .update({ lender_name: lender.trim(), logo_url: safeLogoUrl(logoUrl), total_limit: totalLimit, admin_fee_rate: num(fee), currency })
      .eq('id', facility.id);
    setBusy(false);
    if (error) {
      notify(`Could not update facility: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Credit facility updated.');
    onClose();
  };

  return (
    <Modal title="Edit Credit Facility" icon={<Pencil className="h-5 w-5 text-sky-600" />} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <div>
          <label className={labelCls}>Lender Name</label>
          <input className={inputCls} value={lender} onChange={(e) => setLender(e.target.value)} required />
        </div>
        <LogoUrlField value={logoUrl} onChange={setLogoUrl} bankName={lender} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>General Limit</label>
            <input type="number" min="0" step="0.01" className={inputCls} value={limit} onChange={(e) => setLimit(e.target.value)} required />
          </div>
          <div>
            <label className={labelCls}>Currency</label>
            <select className={inputCls} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls}>Admin Fee Rate (%)</label>
          <input type="number" min="0" step="0.001" className={inputCls} value={fee} onChange={(e) => setFee(e.target.value)} />
        </div>
        <p className="text-xs text-slate-500">Currently utilized: {fmtMoney(utilized, facility.currency)}</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Save Changes
          </button>
        </div>
      </form>
    </Modal>
  );
}

function EditDrawdownModal({
  drawdown,
  facilities,
  transfers,
  payables,
  payees,
  categories,
  linkedCategoryId,
  utilizedByFacility,
  hasLinkedPayable,
  userId,
  onClose,
  reload,
  notify,
}: {
  drawdown: Drawdown;
  facilities: Facility[];
  transfers: VendorTransfer[];
  payables: Payable[];
  payees: NamedItem[];
  categories: NamedItem[];
  linkedCategoryId: string | null;
  utilizedByFacility: Map<string, number>;
  hasLinkedPayable: boolean;
  userId: string;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const initialDuration = drawdown.duration_days ?? daysBetween(drawdown.grant_date, drawdown.repayment_date);
  const [facilityId, setFacilityId] = useState(drawdown.facility_id);
  const [grantDate, setGrantDate] = useState(drawdown.grant_date);
  const [principal, setPrincipal] = useState(String(drawdown.principal_amount));
  const [repaymentDate, setRepaymentDate] = useState(drawdown.repayment_date);
  const [repaymentAmount, setRepaymentAmount] = useState(String(drawdown.repayment_amount));
  const [duration, setDuration] = useState(String(initialDuration));
  const [rate, setRate] = useState(
    drawdown.profit_rate === null ? String(impliedRate(drawdown.principal_amount, drawdown.repayment_amount, initialDuration) ?? '') : String(drawdown.profit_rate),
  );
  const [notes, setNotes] = useState(drawdownNoteText(drawdown));
  const [bankRef, setBankRef] = useState(drawdownBankRef(drawdown));
  const [transferDrafts, setTransferDrafts] = useState<TransferDraft[]>(() => transfers.map(draftFromTransfer));
  const [categorySel, setCategorySel] = useState<string>(linkedCategoryId ?? findBankCategory(categories)?.id ?? AUTO_BANK_CATEGORY);
  const [busy, setBusy] = useState(false);
  const [restored, setRestored] = useState(false);
  const draft = useFormDraft(
    `editDrawdown.${drawdown.id}`,
    { facilityId, grantDate, principal, repaymentDate, repaymentAmount, duration, rate, notes, bankRef, transferDrafts, categorySel },
    (d) => {
      setFacilityId(d.facilityId);
      setGrantDate(d.grantDate);
      setPrincipal(d.principal);
      setRepaymentDate(d.repaymentDate);
      setRepaymentAmount(d.repaymentAmount);
      setDuration(d.duration);
      setRate(d.rate);
      setNotes(d.notes);
      setBankRef(d.bankRef);
      setTransferDrafts(Array.isArray(d.transferDrafts) ? d.transferDrafts : []);
      setCategorySel(d.categorySel);
    },
    () => setRestored(true),
  );
  const cancel = () => {
    draft.clear();
    onClose();
  };

  const facility = facilities.find((f) => f.id === facilityId) ?? null;
  const p = round2(num(principal));
  const r = round2(num(repaymentAmount));
  const days = Math.round(num(duration));
  const margin = round2(r - p);

  // Keep Grant Date, Duration and Repayment Date consistent with each other.
  const onGrantChange = (v: string) => {
    setGrantDate(v);
    if (v && days > 0) setRepaymentDate(addDays(v, days));
  };
  const onDurationChange = (v: string) => {
    setDuration(v);
    const n = Math.round(num(v));
    if (grantDate && n > 0) setRepaymentDate(addDays(grantDate, n));
  };
  const onRepaymentDateChange = (v: string) => {
    setRepaymentDate(v);
    if (grantDate && v) setDuration(String(daysBetween(grantDate, v)));
  };
  const recalcFromRate = () => {
    const m = round2(p * (num(rate) / 100) * (days / 360));
    setRepaymentAmount(String(round2(p + m)));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!facility) {
      notify('Please select a lender.', 'error');
      return;
    }
    if (p <= 0) {
      notify('Principal amount must be greater than zero.', 'error');
      return;
    }
    if (!grantDate || !repaymentDate || days <= 0 || daysBetween(grantDate, repaymentDate) !== days) {
      notify('Repayment date must be after the grant date and match the duration.', 'error');
      return;
    }
    if (r < p) {
      notify('Repayment amount cannot be less than the principal.', 'error');
      return;
    }
    if (r < drawdown.repaid_amount - 0.005) {
      notify(`Repayment amount cannot be less than the amount already repaid (${fmtMoney(drawdown.repaid_amount, facility.currency)}).`, 'error');
      return;
    }
    const isRepaid = drawdown.is_repaid || drawdown.repaid_amount >= r - 0.005;
    const newRepaid = isRepaid ? r : round2(drawdown.repaid_amount);
    const after: Drawdown = { ...drawdown, facility_id: facility.id, principal_amount: p, repayment_amount: r, repaid_amount: newRepaid, is_repaid: isRepaid };
    const ownBefore = drawdown.facility_id === facility.id ? drawdownUtilized(drawdown) : 0;
    if (facility.is_frozen && drawdownUtilized(after) > ownBefore + 0.005) {
      notify(
        drawdown.facility_id === facility.id
          ? `${facility.lender_name} is frozen — the utilized amount of this drawdown can't be increased until it is unfrozen.`
          : `${facility.lender_name} is frozen — drawdowns can't be moved onto it until it is unfrozen.`,
        'error',
      );
      return;
    }
    const available = facility.total_limit - (utilizedByFacility.get(facility.id) ?? 0) + ownBefore;
    if (drawdownUtilized(after) > available + 0.005) {
      notify(`Principal exceeds the available balance of ${facility.lender_name} (${fmtMoney(available, facility.currency)}).`, 'error');
      return;
    }
    const transferError = validateTransferDrafts(transferDrafts, transfers, payables, facility.currency);
    if (transferError) {
      notify(transferError, 'error');
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from('facility_drawdowns')
      .update({
        facility_id: facility.id,
        grant_date: grantDate,
        principal_amount: p,
        repayment_date: repaymentDate,
        repayment_amount: r,
        repaid_amount: newRepaid,
        is_repaid: isRepaid,
        duration_days: days,
        profit_rate: rate.trim() === '' ? null : num(rate),
        bank_reference_no: bankRef.trim() || null,
        notes: notes.trim(),
      })
      .eq('id', drawdown.id);
    if (error) {
      setBusy(false);
      notify(`Could not update drawdown: ${error.message}`, 'error');
      return;
    }

    // Sync the linked row in the unified payments schedule.
    let syncError = '';
    try {
      const categoryId = await resolveDrawdownCategory(drawdown.company_id, categorySel, categories);
      if (hasLinkedPayable) {
        const patch: Row = {
          category_id: categoryId,
          due_date: repaymentDate,
          total_amount: r,
          paid_amount: newRepaid,
          currency: facility.currency,
          status: computeStatus(r, newRepaid),
        };
        if (facility.id !== drawdown.facility_id) {
          patch.payee_id = await ensurePayeeId(drawdown.company_id, facility.lender_name, payees);
        }
        const { error: pErr } = await supabase.from('payables').update(patch).eq('drawdown_id', drawdown.id);
        if (pErr) throw pErr;
      } else if (!isRepaid) {
        await insertBankRepaymentPayable({ ...after, grant_date: grantDate, repayment_date: repaymentDate }, facility, payees, userId, categoryId);
      }
    } catch (err) {
      syncError = errorMessage(err);
    }
    // Vendor transfers (insert / update / delete) + settle linked payables.
    let transferError2 = '';
    try {
      const warnings = await syncVendorTransfers({
        drawdownId: drawdown.id,
        companyId: drawdown.company_id,
        drafts: transferDrafts,
        existing: transfers,
        payables,
        payees,
        userId,
        defaultDate: grantDate,
        bankRef: bankRef.trim(),
      });
      transferError2 = warnings.join(' ');
    } catch (err) {
      transferError2 = `Vendor transfers could not be saved: ${errorMessage(err)}`;
    }
    setBusy(false);
    await reload();
    if (syncError) notify(`Drawdown updated, but the linked payment could not be synced: ${syncError}`, 'error');
    else if (transferError2) notify(`Drawdown updated. ${transferError2}`, 'error');
    else notify('Drawdown updated and synced to the payments schedule.');
    draft.clear();
    onClose();
  };

  return (
    <Modal title="Edit Facility Drawdown" icon={<Pencil className="h-5 w-5 text-sky-600" />} onClose={cancel} wide>
      <form onSubmit={save} className="space-y-4">
        {restored && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
            Your unsaved changes to this drawdown were restored from an auto-saved draft. Save to apply them or Cancel to discard.
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className={labelCls}>Lender</label>
            <select className={inputCls} value={facilityId} onChange={(e) => setFacilityId(e.target.value)} required>
              {facilities.map((f) => (
                <option key={f.id} value={f.id} disabled={f.is_frozen && f.id !== drawdown.facility_id}>
                  {f.lender_name} ({f.currency}){f.is_frozen ? ' (Frozen)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Grant Date</label>
            <input type="date" className={inputCls} value={grantDate} onChange={(e) => onGrantChange(e.target.value)} required />
          </div>
          <div>
            <label className={labelCls}>Principal Amount</label>
            <input type="number" min="0" step="0.01" className={inputCls} value={principal} onChange={(e) => setPrincipal(e.target.value)} required />
          </div>
          <div>
            <label className={labelCls}>Duration (Days)</label>
            <input type="number" min="1" step="1" className={inputCls} value={duration} onChange={(e) => onDurationChange(e.target.value)} required />
          </div>
          <div>
            <label className={labelCls}>Repayment Date</label>
            <input type="date" className={inputCls} value={repaymentDate} onChange={(e) => onRepaymentDateChange(e.target.value)} required />
          </div>
          <div>
            <label className={labelCls}>Profit Rate (%)</label>
            <div className="flex gap-2">
              <input type="number" min="0" step="0.0001" className={inputCls} value={rate} onChange={(e) => setRate(e.target.value)} />
              <button type="button" className={`${btnSecondary} shrink-0 px-3`} onClick={recalcFromRate} title="Recalculate repayment amount from rate">
                <Calculator className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div>
            <label className={labelCls}>Repayment Amount</label>
            <input type="number" min="0" step="0.01" className={inputCls} value={repaymentAmount} onChange={(e) => setRepaymentAmount(e.target.value)} required />
          </div>
          <div className="lg:col-span-2">
            <label className={labelCls}>Category</label>
            <DrawdownCategorySelect categories={categories} value={categorySel} onChange={setCategorySel} />
          </div>
          <div className="lg:col-span-2">
            <label className={labelCls}>Bank Reference #</label>
            <input className={inputCls} value={bankRef} onChange={(e) => setBankRef(e.target.value)} placeholder="e.g. TRF-2026-0147" />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className={labelCls}>Notes</label>
            <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <VendorTransfersEditor
          drafts={transferDrafts}
          setDrafts={setTransferDrafts}
          principal={p}
          currency={facility?.currency}
          payees={payees}
          payables={payables}
          existing={transfers}
          defaultDate={grantDate}
        />

        <div className="grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 sm:grid-cols-4">
          <CalcCell label="Profit Margin" value={fmtMoney(margin, facility?.currency)} auto danger={margin < 0} />
          <CalcCell label="Implied Rate" value={(() => { const ir = impliedRate(p, r, days); return ir === null ? '—' : `${ir.toFixed(4)}%`; })()} auto />
          <CalcCell label="Already Repaid" value={fmtMoney(drawdown.repaid_amount, facility?.currency)} />
          <CalcCell label="Remaining After Edit" value={fmtMoney(Math.max(0, r - drawdown.repaid_amount), facility?.currency)} strong />
        </div>
        <p className="text-[11px] text-slate-500">
          Changing the grant date or duration updates the repayment date (and vice-versa). Use the calculator button to recompute the repayment amount as
          Principal × Rate ÷ 100 × Days ÷ 360. The linked row in the payments schedule is updated automatically.
        </p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={cancel}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Save Changes
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AddFacilityModal({
  companyId,
  onClose,
  reload,
  notify,
}: {
  companyId: string;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const [lender, setLender] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [limit, setLimit] = useState('');
  const [fee, setFee] = useState('');
  const [currency, setCurrency] = useState<Currency>('SAR');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const totalLimit = round2(num(limit));
    if (!lender.trim() || totalLimit <= 0) {
      notify('Lender name and a positive limit are required.', 'error');
      return;
    }
    if (logoUrl.trim() && !safeLogoUrl(logoUrl)) {
      notify('Bank Logo URL must be a full http(s):// link (or leave it empty).', 'error');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('credit_facilities').insert({
      company_id: companyId,
      lender_name: lender.trim(),
      logo_url: safeLogoUrl(logoUrl),
      total_limit: totalLimit,
      admin_fee_rate: num(fee),
      currency,
    });
    setBusy(false);
    if (error) {
      notify(`Could not add facility: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Credit facility added.');
    onClose();
  };

  return (
    <Modal title="Add Credit Facility" icon={<Landmark className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Lender Name</label>
          <input className={inputCls} value={lender} onChange={(e) => setLender(e.target.value)} required />
        </div>
        <LogoUrlField value={logoUrl} onChange={setLogoUrl} bankName={lender} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>General Limit</label>
            <input type="number" min="0" step="0.01" className={inputCls} value={limit} onChange={(e) => setLimit(e.target.value)} required />
          </div>
          <div>
            <label className={labelCls}>Currency</label>
            <select className={inputCls} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls}>Admin Fee (%)</label>
          <input type="number" min="0" step="0.001" className={inputCls} value={fee} onChange={(e) => setFee(e.target.value)} placeholder="e.g. 1.5" />
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Save Facility
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Admin panel                                                         */
/* ------------------------------------------------------------------ */

function AdminPanel({
  companies,
  currentUserId,
  onClose,
  onCompaniesChanged,
  onProfilesChanged,
  notify,
}: {
  companies: Company[];
  currentUserId: string;
  onClose: () => void;
  onCompaniesChanged: () => Promise<void>;
  onProfilesChanged: () => Promise<void>;
  notify: Notify;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { role: Role; company_id: string }>>({});
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoadingUsers(true);
    const { data, error } = await supabase.from('profiles').select('*').order('email');
    setLoadingUsers(false);
    if (error) {
      notify(`Failed to load users: ${error.message}`, 'error');
      return;
    }
    const list = ((data ?? []) as Row[]).map(mapProfile);
    setProfiles(list);
    setDrafts(Object.fromEntries(list.map((p) => [p.id, { role: p.role, company_id: p.company_id ?? '' }])));
  }, [notify]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const createCompany = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('companies').insert({ name: name.trim(), code: code.trim().toUpperCase() || null });
    setBusy(false);
    if (error) {
      notify(`Could not create company: ${error.message}`, 'error');
      return;
    }
    setName('');
    setCode('');
    await onCompaniesChanged();
    notify('Company created.');
  };

  const saveUser = async (p: Profile) => {
    const draft = drafts[p.id];
    if (!draft) return;
    if (p.id === currentUserId && draft.role !== 'Admin') {
      if (!window.confirm('You are removing your own Admin role. You will lose access to this panel. Continue?')) return;
    }
    setSavingId(p.id);
    const { error } = await supabase
      .from('profiles')
      .update({ role: draft.role, company_id: draft.company_id || null })
      .eq('id', p.id);
    setSavingId(null);
    if (error) {
      notify(`Could not update user: ${error.message}`, 'error');
      return;
    }
    notify(`Updated ${p.email || p.full_name}.`);
    await loadProfiles();
    if (p.id === currentUserId) await onProfilesChanged();
  };

  return (
    <Modal title="Admin Panel" icon={<Settings2 className="h-5 w-5 text-emerald-600" />} onClose={onClose} wide>
      <section className="mb-6">
        <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700">
          <Building2 className="h-4 w-4 text-emerald-600" /> Companies
        </h4>
        <form onSubmit={createCompany} className="mb-3 grid gap-2 sm:grid-cols-[1fr_140px_auto]">
          <input className={inputCls} placeholder="Company name" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className={inputCls} placeholder="Code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={busy || !name.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {companies.length === 0 && <p className="text-sm text-slate-400">No companies yet.</p>}
          {companies.map((c) => (
            <span key={c.id} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
              <Building2 className="h-3 w-3" /> {c.name}
              {c.code && <span className="text-slate-400">· {c.code}</span>}
            </span>
          ))}
        </div>
      </section>

      <section>
        <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700">
          <Users className="h-4 w-4 text-emerald-600" /> Users &amp; Roles
        </h4>
        <div className="rounded-lg border border-slate-200 sm:max-h-[50vh] sm:overflow-auto">
          <div className="sticky top-0 hidden grid-cols-[minmax(0,1fr)_140px_200px_96px] gap-3 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid">
            <span>User</span>
            <span>Role</span>
            <span>Company</span>
            <span />
          </div>
          {loadingUsers ? (
            <div className="px-3 py-6 text-center">
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-emerald-600" />
            </div>
          ) : profiles.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-slate-400">No users found.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {profiles.map((p) => {
                const draft = drafts[p.id] ?? { role: p.role, company_id: p.company_id ?? '' };
                const dirty = draft.role !== p.role || (draft.company_id || null) !== p.company_id;
                return (
                  <div
                    key={p.id}
                    className="grid grid-cols-1 gap-2 px-3 py-3 sm:grid-cols-2 md:grid-cols-[minmax(0,1fr)_140px_200px_96px] md:items-center md:gap-3 md:py-2"
                  >
                    <div className="min-w-0 sm:col-span-2 md:col-span-1">
                      <p className="truncate font-medium text-slate-800">{p.full_name || '—'}</p>
                      <p className="truncate text-xs text-slate-500">{p.email}</p>
                    </div>
                    <div>
                      <label className={`${labelCls} md:hidden`}>Role</label>
                      <select
                        className={inputCls}
                        value={draft.role}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [p.id]: { ...draft, role: e.target.value as Role } }))}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={`${labelCls} md:hidden`}>Company</label>
                      <select
                        className={inputCls}
                        value={draft.company_id}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [p.id]: { ...draft, company_id: e.target.value } }))}
                      >
                        <option value="">— Unassigned —</option>
                        {companies.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      className={`${btnPrimary} w-full sm:col-span-2 md:col-span-1`}
                      disabled={!dirty || savingId === p.id}
                      onClick={() => void saveUser(p)}
                    >
                      {savingId === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      Save
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Note: permissions are enforced by Supabase Row Level Security. Admins need RLS policies that allow reading and updating all profiles.
        </p>
      </section>
    </Modal>
  );
}

