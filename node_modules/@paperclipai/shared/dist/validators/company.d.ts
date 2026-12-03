import { z } from "zod";
export declare const interactionResolverGovernanceSchema: z.ZodDefault<z.ZodObject<{
    suggest_tasks: z.ZodOptional<z.ZodObject<{
        defaultPolicy: z.ZodOptional<z.ZodEnum<{
            anyone: "anyone";
            board_only: "board_only";
            board_or_agents: "board_or_agents";
            human_only: "human_only";
            not_creator: "not_creator";
        }>>;
        cap: z.ZodOptional<z.ZodEnum<{
            anyone: "anyone";
            board_only: "board_only";
            board_or_agents: "board_or_agents";
            human_only: "human_only";
            not_creator: "not_creator";
        }>>;
    }, z.core.$strict>>;
    ask_user_questions: z.ZodOptional<z.ZodObject<{
        defaultPolicy: z.ZodOptional<z.ZodEnum<{
            anyone: "anyone";
            board_only: "board_only";
            board_or_agents: "board_or_agents";
            human_only: "human_only";
            not_creator: "not_creator";
        }>>;
        cap: z.ZodOptional<z.ZodEnum<{
            anyone: "anyone";
            board_only: "board_only";
            board_or_agents: "board_or_agents";
            human_only: "human_only";
            not_creator: "not_creator";
        }>>;
    }, z.core.$strict>>;
    request_confirmation: z.ZodOptional<z.ZodObject<{
        defaultPolicy: z.ZodOptional<z.ZodEnum<{
            anyone: "anyone";
            board_only: "board_only";
            board_or_agents: "board_or_agents";
            human_only: "human_only";
            not_creator: "not_creator";
        }>>;
        cap: z.ZodOptional<z.ZodEnum<{
            anyone: "anyone";
            board_only: "board_only";
            board_or_agents: "board_or_agents";
            human_only: "human_only";
            not_creator: "not_creator";
        }>>;
    }, z.core.$strict>>;
    request_checkbox_confirmation: z.ZodOptional<z.ZodObject<{
        defaultPolicy: z.ZodOptional<z.ZodEnum<{
            anyone: "anyone";
            board_only: "board_only";
            board_or_agents: "board_or_agents";
            human_only: "human_only";
            not_creator: "not_creator";
        }>>;
        cap: z.ZodOptional<z.ZodEnum<{
            anyone: "anyone";
            board_only: "board_only";
            board_or_agents: "board_or_agents";
            human_only: "human_only";
            not_creator: "not_creator";
        }>>;
    }, z.core.$strict>>;
    request_item_verdicts: z.ZodOptional<z.ZodObject<{
        defaultPolicy: z.ZodOptional<z.ZodEnum<{
            anyone: "anyone";
            board_only: "board_only";
            board_or_agents: "board_or_agents";
            human_only: "human_only";
            not_creator: "not_creator";
        }>>;
        cap: z.ZodOptional<z.ZodEnum<{
            anyone: "anyone";
            board_only: "board_only";
            board_or_agents: "board_or_agents";
            human_only: "human_only";
            not_creator: "not_creator";
        }>>;
    }, z.core.$strict>>;
}, z.core.$strict>>;
export declare const createCompanySchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    budgetMonthlyCents: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    defaultResponsibleUserId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type CreateCompany = z.infer<typeof createCompanySchema>;
export declare const updateCompanySchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    budgetMonthlyCents: z.ZodOptional<z.ZodDefault<z.ZodOptional<z.ZodNumber>>>;
    defaultResponsibleUserId: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    status: z.ZodOptional<z.ZodEnum<{
        active: "active";
        archived: "archived";
        paused: "paused";
    }>>;
    spentMonthlyCents: z.ZodOptional<z.ZodNumber>;
    defaultDecisionOwnerUserId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    budgetOwnerUserId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    requireBoardApprovalForNewAgents: z.ZodOptional<z.ZodBoolean>;
    interactionResolverGovernance: z.ZodOptional<z.ZodDefault<z.ZodObject<{
        suggest_tasks: z.ZodOptional<z.ZodObject<{
            defaultPolicy: z.ZodOptional<z.ZodEnum<{
                anyone: "anyone";
                board_only: "board_only";
                board_or_agents: "board_or_agents";
                human_only: "human_only";
                not_creator: "not_creator";
            }>>;
            cap: z.ZodOptional<z.ZodEnum<{
                anyone: "anyone";
                board_only: "board_only";
                board_or_agents: "board_or_agents";
                human_only: "human_only";
                not_creator: "not_creator";
            }>>;
        }, z.core.$strict>>;
        ask_user_questions: z.ZodOptional<z.ZodObject<{
            defaultPolicy: z.ZodOptional<z.ZodEnum<{
                anyone: "anyone";
                board_only: "board_only";
                board_or_agents: "board_or_agents";
                human_only: "human_only";
                not_creator: "not_creator";
            }>>;
            cap: z.ZodOptional<z.ZodEnum<{
                anyone: "anyone";
                board_only: "board_only";
                board_or_agents: "board_or_agents";
                human_only: "human_only";
                not_creator: "not_creator";
            }>>;
        }, z.core.$strict>>;
        request_confirmation: z.ZodOptional<z.ZodObject<{
            defaultPolicy: z.ZodOptional<z.ZodEnum<{
                anyone: "anyone";
                board_only: "board_only";
                board_or_agents: "board_or_agents";
                human_only: "human_only";
                not_creator: "not_creator";
            }>>;
            cap: z.ZodOptional<z.ZodEnum<{
                anyone: "anyone";
                board_only: "board_only";
                board_or_agents: "board_or_agents";
                human_only: "human_only";
                not_creator: "not_creator";
            }>>;
        }, z.core.$strict>>;
        request_checkbox_confirmation: z.ZodOptional<z.ZodObject<{
            defaultPolicy: z.ZodOptional<z.ZodEnum<{
                anyone: "anyone";
                board_only: "board_only";
                board_or_agents: "board_or_agents";
                human_only: "human_only";
                not_creator: "not_creator";
            }>>;
            cap: z.ZodOptional<z.ZodEnum<{
                anyone: "anyone";
                board_only: "board_only";
                board_or_agents: "board_or_agents";
                human_only: "human_only";
                not_creator: "not_creator";
            }>>;
        }, z.core.$strict>>;
        request_item_verdicts: z.ZodOptional<z.ZodObject<{
            defaultPolicy: z.ZodOptional<z.ZodEnum<{
                anyone: "anyone";
                board_only: "board_only";
                board_or_agents: "board_or_agents";
                human_only: "human_only";
                not_creator: "not_creator";
            }>>;
            cap: z.ZodOptional<z.ZodEnum<{
                anyone: "anyone";
                board_only: "board_only";
                board_or_agents: "board_or_agents";
                human_only: "human_only";
                not_creator: "not_creator";
            }>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    feedbackDataSharingEnabled: z.ZodOptional<z.ZodBoolean>;
    feedbackDataSharingConsentAt: z.ZodOptional<z.ZodNullable<z.ZodCoercedDate<unknown>>>;
    feedbackDataSharingConsentByUserId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    feedbackDataSharingTermsVersion: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    logoAssetId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type UpdateCompany = z.infer<typeof updateCompanySchema>;
export declare const updateCompanyBrandingSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    logoAssetId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export type UpdateCompanyBranding = z.infer<typeof updateCompanyBrandingSchema>;
//# sourceMappingURL=company.d.ts.map