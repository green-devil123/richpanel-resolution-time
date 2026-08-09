/**
 * Hand-written OpenAPI 3.0 specification for the Richpanel Resolution Time API.
 *
 * This is a plain data object (not JSDoc-comment-derived) so it stays a single source of
 * truth that's easy to review as a whole, rather than scattered across every route file.
 * It is served as interactive Swagger UI at `/api-docs` and as raw JSON at
 * `/api-docs.json` (see `src/app.ts`).
 */

const errorCodeExample = {
  type: 'object',
  properties: {
    success: { type: 'boolean', example: false },
    error: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          enum: [
            'VALIDATION_ERROR',
            'INVALID_DATE_RANGE',
            'NOT_FOUND',
            'AGENT_NOT_FOUND',
            'SCHEDULE_NOT_FOUND',
            'DUPLICATE_EMAIL',
            'DUPLICATE_DAY',
            'CONFLICT',
            'INTERNAL_ERROR',
          ],
        },
        message: { type: 'string', example: 'name is required and must be a non-empty string' },
      },
      required: ['code', 'message'],
    },
  },
  required: ['success', 'error'],
};

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Richpanel — Resolution Time API',
    version: '1.0.0',
    description: `
Calculates how many **business hours** an agent actually spent on a support ticket,
based on their configured working schedule — not the raw wall-clock duration between
when a ticket was opened and closed.

### How the pieces fit together
- **Agents** are the people who handle tickets.
- **Schedules** define a recurring weekly working-hours pattern (7 days, each with a
  start/end time and an "is this a working day" flag), in a specific IANA timezone.
  A schedule can represent an overnight shift (e.g. \`22:00\`–\`06:00\`).
- An **Agent** is assigned to at most one **Schedule** at a time (via
  \`PUT /api/agents/{agentId}/schedule\`).
- The **Resolution Time Report** endpoint takes an arbitrary \`[startTime, endTime)\`
  window (e.g. a ticket's open/close timestamps that you already know from elsewhere)
  and, for every agent that currently has a schedule assigned, computes how many of the
  minutes in that window overlap with that agent's working hours. It does **not** track
  tickets itself — there is no ticket entity or lifecycle in this API; it is a pure,
  stateless calculator that you feed already-known timestamps into.

### Response envelope
Every response is JSON, wrapped consistently:

\`\`\`jsonc
// Success
{ "success": true, "data": { /* ... */ } }

// Error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }
\`\`\`
    `.trim(),
  },
  servers: [{ url: '/api', description: 'API base path (relative to whichever host serves this app)' }],
  tags: [
    { name: 'Health', description: 'Service liveness check' },
    { name: 'Agents', description: 'Manage agents and their schedule assignment' },
    { name: 'Schedules', description: 'Manage recurring weekly working-hours schedules' },
    {
      name: 'Reports',
      description: 'Stateless business-hours calculator for a given time window, across all scheduled agents',
    },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        description: 'Returns 200 as long as the process is up. Does not check the database connection.',
        responses: {
          '200': {
            description: 'Service is up',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: { status: { type: 'string', example: 'ok' } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },

    '/agents': {
      get: {
        tags: ['Agents'],
        summary: 'List all agents',
        description: 'Returns every agent, each including a summary of its currently assigned schedule (or `null` if unassigned).',
        responses: {
          '200': {
            description: 'List of agents',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { type: 'array', items: { $ref: '#/components/schemas/Agent' } },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Agents'],
        summary: 'Create an agent',
        description: 'Creates a new agent with no schedule assigned. `email` must be unique across all agents.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateAgentInput' },
              example: { name: 'Alice', email: 'alice@example.com' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Agent created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { success: { type: 'boolean', example: true }, data: { $ref: '#/components/schemas/Agent' } },
                },
              },
            },
          },
          '400': { description: 'Validation error (e.g. missing/invalid `name` or `email`)', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          '409': {
            description: 'A DUPLICATE_EMAIL conflict — another agent already uses this email',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },

    '/agents/{id}': {
      parameters: [{ $ref: '#/components/parameters/AgentId' }],
      get: {
        tags: ['Agents'],
        summary: 'Get a single agent',
        responses: {
          '200': {
            description: 'The agent',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { success: { type: 'boolean', example: true }, data: { $ref: '#/components/schemas/Agent' } },
                },
              },
            },
          },
          '404': { description: 'AGENT_NOT_FOUND', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
      put: {
        tags: ['Agents'],
        summary: "Update an agent's name/email",
        description: 'Partial update — provide only the field(s) you want to change. At least one of `name`/`email` is required.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateAgentInput' },
              example: { name: 'Alice Smith' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Updated agent',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { success: { type: 'boolean', example: true }, data: { $ref: '#/components/schemas/Agent' } },
                },
              },
            },
          },
          '400': { description: 'Validation error, or no fields provided', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          '404': { description: 'AGENT_NOT_FOUND', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          '409': { description: 'DUPLICATE_EMAIL', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
      delete: {
        tags: ['Agents'],
        summary: 'Delete an agent',
        description: 'Also removes the agent’s schedule assignment (if any) via cascading delete. The schedule itself is not deleted.',
        responses: {
          '204': { description: 'Deleted — no content' },
          '404': { description: 'AGENT_NOT_FOUND', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },

    '/agents/{agentId}/schedule': {
      put: {
        tags: ['Agents'],
        summary: 'Assign or unassign an agent’s schedule',
        description:
          'Set `scheduleId` to a schedule’s id to assign it (replacing any previous assignment), or `null` to unassign. An agent can only be on one active schedule at a time.',
        parameters: [
          {
            name: 'agentId',
            in: 'path',
            required: true,
            schema: { type: 'integer', minimum: 1 },
            description: 'Id of the agent to assign/unassign a schedule for',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/AssignScheduleInput' },
              examples: {
                assign: { summary: 'Assign schedule 1', value: { scheduleId: 1 } },
                unassign: { summary: 'Unassign current schedule', value: { scheduleId: null } },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Agent with updated schedule assignment',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { success: { type: 'boolean', example: true }, data: { $ref: '#/components/schemas/Agent' } },
                },
              },
            },
          },
          '400': { description: 'VALIDATION_ERROR — `scheduleId` must be a positive integer or `null`', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          '404': { description: 'AGENT_NOT_FOUND or SCHEDULE_NOT_FOUND', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },

    '/schedules': {
      get: {
        tags: ['Schedules'],
        summary: 'List all schedules',
        description: 'Returns every schedule with its 7 configured days and the agents currently assigned to it.',
        responses: {
          '200': {
            description: 'List of schedules',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { type: 'array', items: { $ref: '#/components/schemas/Schedule' } },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Schedules'],
        summary: 'Create a schedule',
        description: 'The `days` array must contain exactly 7 entries, one per `dayOfWeek` (0=Sunday..6=Saturday), no duplicates.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateScheduleInput' },
              example: {
                name: 'India Support',
                timezone: 'Asia/Kolkata',
                days: [
                  { dayOfWeek: 0, startTime: '09:00', endTime: '18:00', isWorkingDay: false },
                  { dayOfWeek: 1, startTime: '09:00', endTime: '18:00', isWorkingDay: true },
                  { dayOfWeek: 2, startTime: '09:00', endTime: '18:00', isWorkingDay: true },
                  { dayOfWeek: 3, startTime: '09:00', endTime: '18:00', isWorkingDay: true },
                  { dayOfWeek: 4, startTime: '09:00', endTime: '18:00', isWorkingDay: true },
                  { dayOfWeek: 5, startTime: '09:00', endTime: '18:00', isWorkingDay: true },
                  { dayOfWeek: 6, startTime: '09:00', endTime: '18:00', isWorkingDay: false },
                ],
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Schedule created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { success: { type: 'boolean', example: true }, data: { $ref: '#/components/schemas/Schedule' } },
                },
              },
            },
          },
          '400': {
            description: 'Validation error — e.g. wrong number of days, invalid timezone, invalid "HH:mm" time, or duplicate dayOfWeek (DUPLICATE_DAY)',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },

    '/schedules/{id}': {
      parameters: [{ $ref: '#/components/parameters/ScheduleId' }],
      get: {
        tags: ['Schedules'],
        summary: 'Get a single schedule',
        responses: {
          '200': {
            description: 'The schedule',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { success: { type: 'boolean', example: true }, data: { $ref: '#/components/schemas/Schedule' } },
                },
              },
            },
          },
          '404': { description: 'SCHEDULE_NOT_FOUND', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
      put: {
        tags: ['Schedules'],
        summary: 'Update a schedule',
        description:
          'Partial update — provide only the field(s) you want to change. If `days` is provided, all 7 days are atomically replaced (not diffed) in a single transaction.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateScheduleInput' },
              example: { name: 'India Support (Updated)' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Updated schedule',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { success: { type: 'boolean', example: true }, data: { $ref: '#/components/schemas/Schedule' } },
                },
              },
            },
          },
          '400': { description: 'Validation error, or no fields provided', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          '404': { description: 'SCHEDULE_NOT_FOUND', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
      delete: {
        tags: ['Schedules'],
        summary: 'Delete a schedule',
        description: 'Cascades: removes the schedule’s days and unassigns (but does not delete) any agents on it.',
        responses: {
          '204': { description: 'Deleted — no content' },
          '404': { description: 'SCHEDULE_NOT_FOUND', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },

    '/reports/resolution-time': {
      post: {
        tags: ['Reports'],
        summary: 'Calculate business hours for every scheduled agent over a time window',
        description: `
Given a \`[startTime, endTime)\` window — e.g. a ticket's known open and close
timestamps — computes, **for every agent that currently has a schedule assigned**, how
many minutes/hours of that window overlap with the agent's own recurring working hours
(converted into the schedule's IANA timezone, fully DST-aware, interval-based so cost
scales with days spanned rather than minutes).

This is a stateless, on-demand calculation: nothing is persisted, and it is not linked
to any specific ticket or agent — it simply reports what every scheduled agent's
business hours would be against the given window. Agents with no schedule assigned are
silently excluded from \`results\`.
        `.trim(),
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ResolutionReportInput' },
              example: { startTime: '2026-08-01T00:00:00.000Z', endTime: '2026-08-08T00:00:00.000Z' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Per-agent business-hours breakdown',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/ResolutionReport' },
                  },
                },
                example: {
                  success: true,
                  data: {
                    startTime: '2026-08-01T00:00:00.000Z',
                    endTime: '2026-08-08T00:00:00.000Z',
                    results: [
                      { agentId: 1, agentName: 'Alice', scheduleName: 'India Support', businessMinutes: 2700, businessHours: 45 },
                    ],
                  },
                },
              },
            },
          },
          '400': {
            description: 'VALIDATION_ERROR (missing/invalid ISO timestamp) or INVALID_DATE_RANGE (`endTime` not strictly after `startTime`)',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
  },

  components: {
    parameters: {
      AgentId: {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'integer', minimum: 1 },
        description: 'Agent id',
      },
      ScheduleId: {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'integer', minimum: 1 },
        description: 'Schedule id',
      },
    },
    schemas: {
      ErrorResponse: errorCodeExample,

      AgentScheduleSummary: {
        type: 'object',
        description: 'Summary of the schedule currently assigned to an agent.',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'India Support' },
          timezone: { type: 'string', example: 'Asia/Kolkata' },
        },
        required: ['id', 'name', 'timezone'],
      },

      Agent: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Alice' },
          email: { type: 'string', format: 'email', example: 'alice@example.com' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          schedule: {
            oneOf: [{ $ref: '#/components/schemas/AgentScheduleSummary' }, { type: 'null' }],
            description: 'The agent’s currently assigned schedule, or `null` if unassigned.',
          },
        },
        required: ['id', 'name', 'email', 'createdAt', 'updatedAt', 'schedule'],
      },

      CreateAgentInput: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 120, example: 'Alice' },
          email: { type: 'string', format: 'email', example: 'alice@example.com' },
        },
        required: ['name', 'email'],
      },

      UpdateAgentInput: {
        type: 'object',
        description: 'At least one of `name`/`email` must be provided.',
        properties: {
          name: { type: 'string', maxLength: 120 },
          email: { type: 'string', format: 'email' },
        },
      },

      AssignScheduleInput: {
        type: 'object',
        properties: {
          scheduleId: {
            nullable: true,
            type: 'integer',
            minimum: 1,
            description: 'Schedule id to assign, or `null` to unassign.',
            example: 1,
          },
        },
        required: ['scheduleId'],
      },

      ScheduleDay: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          dayOfWeek: {
            type: 'integer',
            minimum: 0,
            maximum: 6,
            description: '0=Sunday .. 6=Saturday (matches JavaScript `Date#getDay()`)',
            example: 1,
          },
          startTime: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '09:00' },
          endTime: {
            type: 'string',
            pattern: '^([01]\\d|2[0-3]):[0-5]\\d$',
            example: '18:00',
            description: 'If `endTime` <= `startTime`, the shift is interpreted as overnight, spanning into the next calendar day.',
          },
          isWorkingDay: { type: 'boolean', example: true },
        },
        required: ['id', 'dayOfWeek', 'startTime', 'endTime', 'isWorkingDay'],
      },

      ScheduleAgentSummary: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Alice' },
          email: { type: 'string', format: 'email', example: 'alice@example.com' },
        },
        required: ['id', 'name', 'email'],
      },

      Schedule: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'India Support' },
          timezone: { type: 'string', description: 'IANA timezone name', example: 'Asia/Kolkata' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          days: { type: 'array', items: { $ref: '#/components/schemas/ScheduleDay' }, minItems: 7, maxItems: 7 },
          agents: { type: 'array', items: { $ref: '#/components/schemas/ScheduleAgentSummary' } },
        },
        required: ['id', 'name', 'timezone', 'createdAt', 'updatedAt', 'days', 'agents'],
      },

      ScheduleDayInput: {
        type: 'object',
        properties: {
          dayOfWeek: { type: 'integer', minimum: 0, maximum: 6, example: 1 },
          startTime: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '09:00' },
          endTime: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '18:00' },
          isWorkingDay: { type: 'boolean', example: true },
        },
        required: ['dayOfWeek', 'startTime', 'endTime', 'isWorkingDay'],
      },

      CreateScheduleInput: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 120, example: 'India Support' },
          timezone: { type: 'string', example: 'Asia/Kolkata' },
          days: {
            type: 'array',
            items: { $ref: '#/components/schemas/ScheduleDayInput' },
            minItems: 7,
            maxItems: 7,
            description: 'Exactly 7 entries, one per dayOfWeek (0-6), no duplicates.',
          },
        },
        required: ['name', 'timezone', 'days'],
      },

      UpdateScheduleInput: {
        type: 'object',
        description: 'At least one of `name`/`timezone`/`days` must be provided. If `days` is provided it must still contain exactly 7 entries.',
        properties: {
          name: { type: 'string', maxLength: 120 },
          timezone: { type: 'string' },
          days: { type: 'array', items: { $ref: '#/components/schemas/ScheduleDayInput' }, minItems: 7, maxItems: 7 },
        },
      },

      ResolutionReportInput: {
        type: 'object',
        properties: {
          startTime: {
            type: 'string',
            format: 'date-time',
            description: 'ISO 8601 timestamp — the ticket’s open time',
            example: '2026-08-01T00:00:00.000Z',
          },
          endTime: {
            type: 'string',
            format: 'date-time',
            description: 'ISO 8601 timestamp — the ticket’s close time. Must be strictly after `startTime`.',
            example: '2026-08-08T00:00:00.000Z',
          },
        },
        required: ['startTime', 'endTime'],
      },

      ResolutionReportResult: {
        type: 'object',
        properties: {
          agentId: { type: 'integer', example: 1 },
          agentName: { type: 'string', example: 'Alice' },
          scheduleName: { type: 'string', example: 'India Support' },
          businessMinutes: { type: 'integer', example: 2700 },
          businessHours: { type: 'number', example: 45 },
        },
        required: ['agentId', 'agentName', 'scheduleName', 'businessMinutes', 'businessHours'],
      },

      ResolutionReport: {
        type: 'object',
        properties: {
          startTime: { type: 'string', format: 'date-time' },
          endTime: { type: 'string', format: 'date-time' },
          results: {
            type: 'array',
            items: { $ref: '#/components/schemas/ResolutionReportResult' },
            description: 'One entry per agent that has a schedule assigned; agents without one are omitted.',
          },
        },
        required: ['startTime', 'endTime', 'results'],
      },
    },
  },
} as const;
