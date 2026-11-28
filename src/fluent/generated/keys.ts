import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    'aiux-color-swatch|employee-360': {
                        table: 'sys_aix_color_swatch'
                        id: 'c99b6bb2e27aa71fc14239be4ae75ad3'
                    }
                    'aiux-experience-page-rel|x-labgj-employee-3-home-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '4e9fd52f00692290f193b0e3e90abebb'
                    }
                    'aiux-experience-prop|appHeadCss': {
                        table: 'sys_aix_experience_properties'
                        id: '1f8cd1e21a29c86d3fae6c0c5dac4664'
                    }
                    'aiux-experience-prop|appPlatform': {
                        table: 'sys_aix_experience_properties'
                        id: '0a3ab4127114f6ebcb401540127ded32'
                    }
                    'aiux-experience-prop|appTailwindCss': {
                        table: 'sys_aix_experience_properties'
                        id: 'f9ac1b0928c60981c1f0a79259ad0ee6'
                    }
                    'aiux-experience|employee-360': {
                        table: 'sys_aix_experience'
                        id: 'ca7afefa236cdc9130afec39dd53e007'
                    }
                    'aiux-layout-widget|lifecycle': {
                        table: 'sys_aix_widget'
                        id: 'ad1f66e5f1b54d7232c9b98f6d8fbd31'
                    }
                    'aiux-page-widget|x-labgj-employee-3-home-page': {
                        table: 'sys_aix_widget'
                        id: '162c40fd898c3c0d4bac343fd94b6a33'
                    }
                    'aiux-page|x-labgj-employee-3-home-page': {
                        table: 'sys_aix_page'
                        id: 'b3678cc5224c17eee58e97d0c8348f59'
                    }
                    'aiux-project|x_labgj_employee_3_employee_360': {
                        table: 'sys_aix_project'
                        id: '44b697a80515b4c26447ee484ce7db78'
                    }
                    'aiux-theme|employee-360': {
                        table: 'sys_aix_theme'
                        id: '02094816884dd281dde503a9d409d79a'
                    }
                    'aiux-widget|aiux-studio-preview': {
                        table: 'sys_aix_widget'
                        id: 'ff3b1c7bdff59c921313a95b5e4487d6'
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: '544d6473a19145458213fc163c2f8d23'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: 'df37c9c47d9946bdaf04af613fd6a5a6'
                    }
                    'sys-analytics-app|employee-360': {
                        table: 'sys_analytics_app'
                        id: '84493d79606814bd1de633ffd881e957'
                    }
                }
                composite: [
                    {
                        table: 'sn_glider_source_artifact_m2m'
                        id: 'accd65a0e4ee4f43b2e8f16ab075508f'
                        key: {
                            application_file: '44b697a80515b4c26447ee484ce7db78'
                            source_artifact: 'd8cbff36dfa54b96b2589ca09e1794f0'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact'
                        id: 'd8cbff36dfa54b96b2589ca09e1794f0'
                        key: {
                            name: 'aiux-source 44b697a80515b4c26447ee484ce7db78'
                        }
                    },
                ]
            }
        }
    }
}
