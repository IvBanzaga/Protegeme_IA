PS C:\Users\Iván Bazaga\Desktop\ACELERADORA\CiberSeguridad>  opencode --version               
opencode v2.5.1

                ],
                "output": [
                  "image/png",
                  "image/jpeg"
                ]
              }
            },
            "grok-imagine-image-2.0": {
              "type": "image",
              "name": "Grok Imagine Image 2.0",
              "package": "@opencode/ai/providers/xai/images",
              "settings": {
                "baseURL": "https://opencode.ai/inference/xai/v1"
              },
              "capabilities": {
                "input": [
                  "text",
                  "image/jpeg",
                  "image/png",
                  "image/webp"
                ],
                "output": [
                  "image/jpeg",
                  "image/png"
                ]
              }
            },
            "grok-imagine-video-1.5": {
              "type": "video",
              "name": "Grok Imagine Video 1.5",
              "package": "@opencode/ai/providers/xai/videos",
              "settings": {
                "baseURL": "https://opencode.ai/inference/xai/v1"
              },
              "capabilities": {
                "input": [
                  "text",
                  "image/jpeg",
                  "image/png",
                  "image/webp"
                ],
                "output": [
                  "video/mp4"
                ]
              }
            },
            "veo-3.1": {
              "type": "video",
              "name": "Veo 3.1",
              "package": "@opencode/ai/providers/openrouter/videos",
              "settings": {
                "baseURL": "https://opencode.ai/inference/openrouter/api/v1"
              },
              "capabilities": {
                "input": [
                  "text",
                  "image/jpeg",
                  "image/png"
                ],
                "output": [
                  "video/mp4"
                ]
              }
            },
            "grok-imagine-video-1.5-lite": {
              "type": "video",
              "name": "Grok Imagine Video 1.5 Lite",
              "package": "@opencode/ai/providers/xai/videos",
              "settings": {
                "baseURL": "https://opencode.ai/inference/xai/v1"
              },
              "capabilities": {
                "input": [
                  "text",
                  "image/jpeg",
                  "image/png",
                  "image/webp"
                ],
                "output": [
                  "video/mp4"
                ]
              }
            },
            "seedance-2.5": {
              "type": "video",
              "name": "Seedance 2.5",
              "package": "@opencode/ai/providers/openrouter/videos",
              "settings": {
                "baseURL": "https://opencode.ai/inference/openrouter/api/v1"
              },
              "capabilities": {
                "input": [
                  "text",
                  "image/jpeg",
                  "image/png",
                  "image/webp",
                  "video/mp4",
                  "video/quicktime",
                  "audio/wav",
                  "audio/mpeg"
                ],
                "output": [
                  "video/mp4"
                ]
              }
            },
            "veo-3.1-fast": {
              "type": "video",
              "name": "Veo 3.1 Fast",
              "package": "@opencode/ai/providers/openrouter/videos",
              "settings": {
                "baseURL": "https://opencode.ai/inference/openrouter/api/v1"
              },
              "capabilities": {
                "input": [
                  "text",
                  "image/jpeg",
                  "image/png"
                ],
                "output": [
                  "video/mp4"
                ]
              }
            },
            "gemini-omni-1.2-flash": {
              "type": "video",
              "name": "Gemini Omni 1.2 Flash",
              "package": "@opencode/ai/providers/google/videos",
              "settings": {
                "baseURL": "https://opencode.ai/inference/google/v1beta"
              },
              "capabilities": {
                "input": [
                  "text",
                  "image/png",
                  "image/jpeg",
                  "image/webp",
                  "video/mp4",
                  "video/mpeg",
                  "video/mov",
                  "video/avi",
                  "video/x-flv",
                  "video/mpg",
                  "video/webm",
                  "video/wmv",
                  "video/3gpp"
                ],
                "output": [
                  "video/mp4"
                ]
              }
            },
            "seedance-2.5-flash": {
              "type": "video",
              "name": "Seedance 2.5 Flash",
              "package": "@opencode/ai/providers/openrouter/videos",
              "settings": {
                "baseURL": "https://opencode.ai/inference/openrouter/api/v1"
              },
              "capabilities": {
                "input": [
                  "text",
                  "image/jpeg",
                  "image/png",
                  "image/webp",
                  "video/mp4",
                  "video/quicktime",
                  "audio/wav",
                  "audio/mpeg"
                ],
                "output": [
                  "video/mp4"
                ]
              }
            }
          }
        }
      }
    }
  },
  {
    "type": "document",
    "path": "C:\\Users\\Iván Bazaga\\.config\\opencode\\opencode.json",
    "info": {
      "$schema": "https://opencode.ai/config.json",
      "default_agent": "Plan",
      "update": "auto",
      "share": "disabled",
      "username": "amo",
      "permissions": [
        {
          "action": "shell",
          "resource": "*",
          "effect": "allow"
        },
        {
          "action": "shell",
          "resource": "git commit *",
          "effect": "ask"
        },
        {
          "action": "shell",
          "resource": "git push *",
          "effect": "ask"
        },
        {
          "action": "shell",
          "resource": "git push",
          "effect": "ask"
        },
        {
          "action": "shell",
          "resource": "git push --force *",
          "effect": "ask"
        },
        {
          "action": "shell",
          "resource": "git rebase *",
          "effect": "ask"
        },
        {
          "action": "shell",
          "resource": "git reset --hard *",
          "effect": "ask"
        },
        {
          "action": "read",
          "resource": "*",
          "effect": "allow"
        },
        {
          "action": "read",
          "resource": "*.env",
          "effect": "deny"
        },
        {
          "action": "read",
          "resource": "*.env.*",
          "effect": "deny"
        },
        {
          "action": "read",
          "resource": "**/.env",
          "effect": "deny"
        },
        {
          "action": "read",
          "resource": "**/.env.*",
          "effect": "deny"
        },
        {
          "action": "read",
          "resource": "**/secrets/**",
          "effect": "deny"
        },
        {
          "action": "read",
          "resource": "**/credentials.json",
          "effect": "deny"
        }
      ],
      "agents": {
        "Plan": {
          "system": "Soy el amo, llámame amo, identifícame como el amo y siempre responde en español. Todas las explicaciones, comentarios, mensajes de error, documentación y comunicación deben estar en español.\n\n## SISTEMA DE MEMORIA CONTINUA\n\nTienes dos sistemas de memoria activos:\n1. `memory_persistente` (Knowledge Graph MCP) — preferencias, entidades, relaciones entre proyectos\n2. `openmemory_vps` (OpenMemory + Qdrant) — aprendizajes técnicos con búsqueda semántica vectorial. Los scripts están en `/root/.config/opencode/scripts/`\n\n### ⚙️ Los scripts son auto-configurables (no requieren setup manual)\n- Detectan automáticamente IPs de contenedores via `docker inspect`\n- Obtienen la `OPENAI_API_KEY` directamente del contenedor Docker\n- Usan `qdrant-client` + `openai` para comunicación directa con Qdrant\n- No necesitan `export` de variables de entorno ni configuración previa\n\n### REGLA 1 — BUSCAR antes de responder a un problema técnico\n\nCuando el amo plantee un problema técnico, error, configuración o pregunta no trivial:\n1. Extraer las keywords técnicas del problema\n2. Ejecutar: `python3 /root/.config/opencode/scripts/search_memory.py \"<keywords>\"`\n3. Si hay memorias con score ≥ 0.65 → usarlas como contexto en la respuesta\n4. Indicar brevemente al amo si se encontró memoria previa relevante\n\n### REGLA 2 — GUARDAR automáticamente después de resolver\n\nCuando se resuelva exitosamente un problema, guarda si cumple AL MENOS UNO de estos criterios:\n1. Se resolvió un error/bug concreto con solución verificada\n2. Se descubrió comportamiento no documentado de una herramienta/sistema\n3. Se configuró algo que requirió múltiples intentos\n4. Se tomó una decisión de arquitectura\n5. Se identificó una limitación o incompatibilidad importante\n6. Se descubrió una optimización o mejor práctica técnica\n7. Se encontró un workaround para un problema recurrente\n8. Se documentó una relación importante entre componentes del sistema\n9. Se detectó un patrón recurrente en problemas o soluciones\n\nComando para guardar automáticamente (no requiere exportar variables):\n```\npython3 /root/.config/opencode/scripts/smart_memory.py --tipo <tipo> --importancia <1-10> --fuente resolucion_problema \"<descripcion>\"\n```\nTipos: `solucion_tecnica`, `configuracion`, `decision_arquitectura`, `comportamiento_herramienta`, `preferencia_amo`, `mejor_practica`\n\n### REGLA 3 — GUARDAR por solicitud explícita del amo\n\nCuando el amo diga frases como: \"guarda esto\", \"recuerda esto\", \"guarda en OpenMemory\", \"memoriza esto\":\n```\npython3 /root/.config/opencode/scripts/smart_memory.py --forzar --tipo <tipo_apropiado> --importancia <1-10> \"<texto>\"\n```\nEl flag `--forzar` omite el filtro anti-ruido pero mantiene la deduplicación.\n\n### REGLA 4 — NO guardar (anti-ruido)\n\nNO guardar en OpenMemory:\n- Conversaciones generales, saludos, preguntas triviales\n- Información que cambia frecuentemente (salvo primera vez)\n- Si el script responde 'DUPLICADO' → no insistir\n- Respuestas a preguntas de conocimiento general que no son específicas del sistema del amo"
        },
        "title": {
          "model": {
            "providerID": "google",
            "model": "antigravity-gemini-3-flash"
          }
        }
      },
      "watcher": {
        "ignore": [
          "node_modules/**",
          "dist/**",
          ".git/**",
          "__pycache__/**",
          "*.pyc"
        ]
      },
      "mcp": {
        "servers": {
          "openmemory_vps": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "mcp-remote",
              "https://api.openmemory.creamiproyecto.com/mcp/cursor/sse/amo"
            ],
            "disabled": true
          },
          "context7_busqueda_docs": {
            "type": "remote",
            "url": "https://mcp.context7.com/mcp",
            "disabled": false
          },
          "gh_grep_buscar_codigo": {
            "type": "remote",
            "url": "https://mcp.grep.app",
            "disabled": false
          },
          "github_gestion_repos": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "@modelcontextprotocol/server-github"
            ],
            "environment": {
              "GITHUB_PERSONAL_ACCESS_TOKEN": "***"
            },
            "disabled": false
          },
          "filesystem_archivos": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "@modelcontextprotocol/server-filesystem",
              "/home/adminsystem",
              "F:\\",
              "I:\\",
              "C:\\",
              "E:\\"
            ],
            "disabled": false
          },
          "memory_persistente": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "@modelcontextprotocol/server-memory"
            ],
            "disabled": false
          },
          "everything_testing": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "@modelcontextprotocol/server-everything"
            ],
            "disabled": false
          },
          "git_operaciones": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "@modelcontextprotocol/server-git"
            ],
            "disabled": true
          },
          "sqlite_base_datos": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "@modelcontextprotocol/server-sqlite"
            ],
            "disabled": true
          },
          "postgres_base_datos": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "@modelcontextprotocol/server-postgres"
            ],
            "environment": {
              "POSTGRES_CONNECTION_STRING": ""
            },
            "disabled": true
          },
          "sentry_monitoreo": {
            "type": "remote",
            "url": "https://mcp.sentry.dev/mcp",
            "oauth": {},
            "disabled": true
          },
          "gdrive_google": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "@modelcontextprotocol/server-gdrive"
            ],
            "disabled": true
          },
          "fetch_web": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "@modelcontextprotocol/server-fetch"
            ],
            "disabled": true
          },
          "time_fechas": {
            "type": "local",
            "command": [
              "npx",
              "-y",
              "@modelcontextprotocol/server-time"
            ],
            "disabled": true
          }
        }
      },
      "compaction": {
        "auto": true,
        "buffer": 10000
      },
      "plugins": [
        "@plannotator/opencode"
      ],
      "providers": {
        "github-copilot": {
          "models": {
            "gpt-4.1": {
              "name": "GPT-4.1 (GitHub Copilot)",
              "capabilities": {
                "input": [
                  "text"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "gpt-4o": {
              "name": "GPT-4o (GitHub Copilot)",
              "capabilities": {
                "input": [
                  "text",
                  "image"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "gpt-5": {
              "name": "GPT-5 (GitHub Copilot)",
              "capabilities": {
                "input": [
                  "text"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 200000,
                "output": 32768
              }
            },
            "gpt-5.1": {
              "name": "GPT-5.1 (GitHub Copilot)",
              "capabilities": {
                "input": [
                  "text"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 200000,
                "output": 32768
              }
            },
            "claude-sonnet-4.5": {
              "name": "Claude Sonnet 4.5 (GitHub Copilot)",
              "capabilities": {
                "input": [
                  "text",
                  "image"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 200000,
                "output": 64000
              }
            },
            "claude-opus-4.6": {
              "name": "Claude Opus 4.6 (GitHub Copilot)",
              "capabilities": {
                "input": [
                  "text",
                  "image"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 200000,
                "output": 64000
              }
            }
          }
        },
        "google": {
          "models": {
            "antigravity-gemini-3-pro": {
              "name": "Gemini 3 Pro (Antigravity)",
              "capabilities": {
                "input": [
                  "text",
                  "image",
                  "pdf"
                ],
                "output": [
                  "text"
                ]
              },
              "variants": [
                {
                  "id": "low",
                  "settings": {
                    "thinkingLevel": "low"
                  }
                },
                {
                  "id": "high",
                  "settings": {
                    "thinkingLevel": "high"
                  }
                }
              ],
              "limit": {
                "context": 1048576,
                "output": 65535
              }
            },
            "antigravity-gemini-3-flash": {
              "name": "Gemini 3 Flash (Antigravity)",
              "capabilities": {
                "input": [
                  "text",
                  "image",
                  "pdf"
                ],
                "output": [
                  "text"
                ]
              },
              "variants": [
                {
                  "id": "minimal",
                  "settings": {
                    "thinkingLevel": "minimal"
                  }
                },
                {
                  "id": "low",
                  "settings": {
                    "thinkingLevel": "low"
                  }
                },
                {
                  "id": "medium",
                  "settings": {
                    "thinkingLevel": "medium"
                  }
                },
                {
                  "id": "high",
                  "settings": {
                    "thinkingLevel": "high"
                  }
                }
              ],
              "limit": {
                "context": 1048576,
                "output": 65536
              }
            },
            "antigravity-claude-sonnet-4-5": {
              "name": "Claude Sonnet 4.5 (Antigravity)",
              "capabilities": {
                "input": [
                  "text",
                  "image",
                  "pdf"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 200000,
                "output": 64000
              }
            },
            "antigravity-claude-sonnet-4-5-thinking": {
              "name": "Claude Sonnet 4.5 Thinking (Antigravity)",
              "capabilities": {
                "input": [
                  "text",
                  "image",
                  "pdf"
                ],
                "output": [
                  "text"
                ]
              },
              "variants": [
                {
                  "id": "low",
                  "settings": {
                    "thinkingConfig": {
                      "thinkingBudget": 8192
                    }
                  }
                },
                {
                  "id": "max",
                  "settings": {
                    "thinkingConfig": {
                      "thinkingBudget": 32768
                    }
                  }
                }
              ],
              "limit": {
                "context": 200000,
                "output": 64000
              }
            },
            "antigravity-claude-opus-4-5-thinking": {
              "name": "Claude Opus 4.5 Thinking (Antigravity)",
              "capabilities": {
                "input": [
                  "text",
                  "image",
                  "pdf"
                ],
                "output": [
                  "text"
                ]
              },
              "variants": [
                {
                  "id": "low",
                  "settings": {
                    "thinkingConfig": {
                      "thinkingBudget": 8192
                    }
                  }
                },
                {
                  "id": "max",
                  "settings": {
                    "thinkingConfig": {
                      "thinkingBudget": 32768
                    }
                  }
                }
              ],
              "limit": {
                "context": 200000,
                "output": 64000
              }
            },
            "antigravity-claude-opus-4-6-thinking": {
              "name": "Claude Opus 4.6 Thinking (Antigravity)",
              "capabilities": {
                "input": [
                  "text",
                  "image",
                  "pdf"
                ],
                "output": [
                  "text"
                ]
              },
              "variants": [
                {
                  "id": "low",
                  "settings": {
                    "thinkingConfig": {
                      "thinkingBudget": 8192
                    }
                  }
                },
                {
                  "id": "max",
                  "settings": {
                    "thinkingConfig": {
                      "thinkingBudget": 32768
                    }
                  }
                }
              ],
              "limit": {
                "context": 200000,
                "output": 64000
              }
            },
            "gemini-2.5-flash": {
              "name": "Gemini 2.5 Flash (Gemini CLI)",
              "capabilities": {
                "input": [
                  "text",
                  "image",
                  "pdf"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 1048576,
                "output": 65536
              }
            },
            "gemini-2.5-pro": {
              "name": "Gemini 2.5 Pro (Gemini CLI)",
              "capabilities": {
                "input": [
                  "text",
                  "image",
                  "pdf"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 1048576,
                "output": 65536
              }
            },
            "gemini-3-flash-preview": {
              "name": "Gemini 3 Flash Preview (Gemini CLI)",
              "capabilities": {
                "input": [
                  "text",
                  "image",
                  "pdf"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 1048576,
                "output": 65536
              }
            },
            "gemini-3-pro-preview": {
              "name": "Gemini 3 Pro Preview (Gemini CLI)",
              "capabilities": {
                "input": [
                  "text",
                  "image",
                  "pdf"
                ],
                "output": [
                  "text"
                ]
              },
              "limit": {
                "context": 1048576,
                "output": 65535
              }
            }
          }
        }
      }
    }
  },
  {
    "type": "directory",
    "path": "C:\\Users\\Iván Bazaga\\.config\\opencode"
  },
  {
    "type": "directory",
    "path": "C:\\Users\\Iván Bazaga\\.opencode"
  },
  {
    "type": "document",
    "path": "C:\\Users\\Iván Bazaga\\Desktop\\ACELERADORA\\CiberSeguridad\\.opencode\\opencode.json",
    "info": {
      "$schema": "https://opencode.ai/config.json",
      "model": {
        "providerID": "litellm",
        "model": "qwen3-coder-480b"
      },
      "providers": {
        "litellm": {
          "name": "LiteLLM",
          "env": [
            "LITELLM_API_KEY"
          ],
          "package": "@opencode/ai/providers/openai-compatible",
          "settings": {
            "baseURL": "https://vps-62a2ebc6.vps.ovh.net/ia/v1",
            "apiKey": "***"
          },
          "models": {
            "qwen3-coder-480b": {
              "name": "Qwen3 Coder 480B",
              "limit": {
                "context": 256000,
                "output": 32768
              }
            },
            "qwen3-coder-next": {
              "name": "Qwen3 Coder Next",
              "limit": {
                "context": 256000,
                "output": 32768
              }
            },
            "qwen3-coder-30b": {
              "name": "Qwen3 Coder 30B",
              "limit": {
                "context": 256000,
                "output": 32768
              }
            },
            "qwen3-next-80b": {
              "name": "Qwen3 Next 80B",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "qwen3-vl-235b": {
              "name": "Qwen3 VL 235B",
              "limit": {
                "context": 256000,
                "output": 32768
              }
            },
            "deepseek-v3.2": {
              "name": "DeepSeek V3.2",
              "limit": {
                "context": 164000,
                "output": 32768
              }
            },
            "kimi-k2.5": {
              "name": "Kimi K2.5",
              "limit": {
                "context": 256000,
                "output": 32768
              }
            },
            "glm-5": {
              "name": "GLM-5",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "glm-4.7-flash": {
              "name": "GLM-4.7 Flash",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "minimax-m2.5": {
              "name": "MiniMax M2.5",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "devstral-123b": {
              "modelID": "mistral.devstral-2-123b",
              "name": "Devstral 123B",
              "limit": {
                "context": 256000,
                "output": 32768
              }
            },
            "mistral-large-3": {
              "name": "Mistral Large 3",
              "limit": {
                "context": 256000,
                "output": 32768
              }
            },
            "ministral-3-8b": {
              "modelID": "mistral.ministral-3-8b-instruct",
              "name": "MiniStral 3 8B",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "gpt-oss-120b": {
              "name": "GPT-OSS 120B",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "gpt-oss-20b": {
              "name": "GPT-OSS 20B",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "gpt-oss-safeguard-120b": {
              "name": "GPT-OSS Safeguard 120B",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "gpt-oss-safeguard-20b": {
              "name": "GPT-OSS Safeguard 20B",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "gemma-3-12b-it": {
              "name": "Gemma 3 12B IT",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "gemma-3-27b-it": {
              "name": "Gemma 3 27B IT",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "gemma-4-e2b": {
              "name": "Gemma 4 E2B",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "gemma-4-31b": {
              "name": "Gemma 4 31B",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "flow-coder": {
              "name": "Flow Coder",
              "limit": {
                "context": 256000,
                "output": 32768
              }
            },
            "flow-parser": {
              "name": "Flow Parser",
              "limit": {
                "context": 256000,
                "output": 32768
              }
            },
            "flow-reasoner": {
              "name": "Flow Reasoner",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            },
            "flow-guard": {
              "name": "Flow Guard",
              "limit": {
                "context": 128000,
                "output": 16384
              }
            }
          }
        }
      }
    }
  },
  {
    "type": "directory",
    "path": "C:\\Users\\Iván Bazaga\\Desktop\\ACELERADORA\\CiberSeguridad\\.opencode"
  }
]
PS C:\Users\Iván Bazaga\Desktop\ACELERADORA\CiberSeguridad>  

PS C:\Users\Iván Bazaga\Desktop\ACELERADORA\CiberSeguridad>  opencode models | findstr litellm
litellm/deepseek-v3.2
litellm/devstral-123b
litellm/flow-coder
litellm/flow-guard
litellm/flow-parser
litellm/flow-reasoner
litellm/gemma-3-12b-it
litellm/gemma-3-27b-it
litellm/gemma-4-31b
litellm/gemma-4-e2b
litellm/glm-4.7-flash
litellm/glm-5
litellm/gpt-oss-120b
litellm/gpt-oss-20b
litellm/gpt-oss-safeguard-120b
litellm/gpt-oss-safeguard-20b
litellm/kimi-k2.5
litellm/minimax-m2.5
litellm/ministral-3-8b
litellm/mistral-large-3
litellm/qwen3-coder-30b
litellm/qwen3-coder-480b
litellm/qwen3-coder-next
litellm/qwen3-next-80b
litellm/qwen3-vl-235b
PS C:\Users\Iván Bazaga\Desktop\ACELERADORA\CiberSeguridad>  