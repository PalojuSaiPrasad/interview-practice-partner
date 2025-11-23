import React from 'react';

const Navigation = ({ currentView, navigateTo }) => {
    return React.createElement('nav', { className: 'navbar' },
        React.createElement('div', { className: 'logo' },
            React.createElement('i', { className: 'fa-solid fa-brain' }),
            React.createElement('span', null, 'Interview Practice Partner')
        ),
        React.createElement('div', { className: 'nav-links' },
            React.createElement('button', {
                className: `nav-btn ${currentView === 'landing' ? 'active' : ''}`,
                onClick: () => navigateTo('landing')
            }, 'Home'),
            React.createElement('button', {
                className: `nav-btn ${currentView === 'history' ? 'active' : ''}`,
                onClick: () => navigateTo('history') // Placeholder
            }, 'History'),
            React.createElement('button', {
                className: `nav-btn ${currentView === 'settings' ? 'active' : ''}`,
                onClick: () => navigateTo('settings') // Placeholder
            }, 'Settings')
        )
    );
};

export default Navigation;
