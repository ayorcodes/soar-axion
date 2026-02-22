const layers = {

    board: {

        /** all board are public by default */
        _default: { anyoneCan: 'read', ownerCan: 'audit' },
        _public:  { anyoneCan: 'create', ownerCan: 'audit' },
        _private: { anyoneCan: 'none' },
        _store:   { anyoneCan: 'read', noOneCan: 'create' },

        post: {

            _default: { inherit: true }, 
            _public:  { inherit: true },
            _private: { inherit: true },
            
            comment: {
                _default: { inherit: true }, 
                reply: {
                    _default: {inherit: true},
                    vote: {
                        _default: {anyoneCan: 'create'},
                    },
                },
                vote: {
                    _default: {anyoneCan: 'create'},
                },
            },
            vote: {
                _default: {anyoneCan: 'create'},
            },
            sticker: {
                _default: {inherit: true},
            }
        }
    },

    school: {
        /** School Management System Layers */
        _default: { 
            anyoneCan: 'none',  // No default access
            ownerCan: 'config'  // School admin can configure their school
        },
        _superadmin: {
            anyoneCan: 'config'  // Superadmin has full access to all schools
        },
        _school_admin: {
            anyoneCan: 'read',   // School admin can read their school
            ownerCan: 'update'   // School admin can update their school
        },
        
        classroom: {
            _default: { inherit: true },  // Inherit from school
            _superadmin: {
                anyoneCan: 'config'  // Superadmin has full access
            },
            _school_admin: {
                anyoneCan: 'create',  // School admin can manage classrooms in their school
                ownerCan: 'config'
            },
            
            student: {
                _default: { inherit: true },
                _superadmin: {
                    anyoneCan: 'config'  // Superadmin has full access
                },
                _school_admin: {
                    anyoneCan: 'create',  // School admin can manage students in their school
                    ownerCan: 'config'
                }
            }
        }
    }
}

const actions = {
    blocked: -1,
    none: 1,
    read: 2,
    create: 3,
    update: 3,  // Same rank as create
    delete: 4,
    audit: 4,
    config: 5
}


module.exports = {
    layers,
    actions
}