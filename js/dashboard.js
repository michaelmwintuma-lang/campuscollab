// check if user is logged in - get from session storage
let user;
try {
  const userData = sessionStorage.getItem('user');
  user = userData ? JSON.parse(userData) : null;
} catch (err) {
  console.error('Error parsing user data:', err);
  user = null;
}

if (!user) {
  // Redirect to root index.html (works for GitHub Pages)
  // Add small delay to prevent redirect loops and allow page to render
  setTimeout(() => {
    const currentPath = window.location.pathname;
    if (currentPath.includes('/frontend/')) {
      window.location.href = '../index.html';
    } else {
      window.location.href = 'index.html';
    }
  }, 100);
} else {
  const nameEl = document.getElementById('userName');
  if (nameEl) nameEl.textContent = user.name;
}

// logout button - ensure it works properly (had issues with multiple listeners)
function setupLogout() {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    // Remove any existing listeners by cloning
    const newLogoutBtn = logoutBtn.cloneNode(true);
    logoutBtn.parentNode.replaceChild(newLogoutBtn, logoutBtn);
    
    // Add new listener
    newLogoutBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      // Clear all session and local storage
      sessionStorage.removeItem('user');
      sessionStorage.clear();
      localStorage.clear();
      // Redirect to login page
      const currentPath = window.location.pathname;
      const currentHref = window.location.href;
      
      if (currentPath.includes('/frontend/') || currentPath.endsWith('/frontend/dashboard.html') || currentHref.includes('/frontend/')) {
        window.location.href = '../index.html';
      } else {
        window.location.href = 'index.html';
      }
    });
  }
}

// Setup logout when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupLogout);
} else {
  // Small delay to ensure DOM is ready
  setTimeout(setupLogout, 100);
}

// Setup back button - goes back in history or to login
function setupBackButton() {
  const backBtn = document.getElementById('backBtn');
  if (backBtn) {
    backBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      
      // Check if there's a previous page in history
      if (window.history.length > 1) {
        window.history.back();
      } else {
        // If no history, redirect to login page as fallback
        const currentPath = window.location.pathname;
        if (currentPath.includes('/frontend/')) {
          window.location.href = '../index.html';
        } else {
          window.location.href = 'index.html';
        }
      }
    });
  }
}

// Setup back button when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupBackButton);
} else {
  setTimeout(setupBackButton, 100);
}

// ============================================================
// ACTIVITY TRACKING SYSTEM - MUST BE DEFINED EARLY
// ============================================================

// Activity types
const ACTIVITY_TYPES = {
  TASK_CREATED: 'task_created',
  TASK_UPDATED: 'task_updated',
  TASK_DELETED: 'task_deleted',
  TASK_STATUS_CHANGED: 'task_status_changed',
  TEAM_CREATED: 'team_created',
  MEMBER_JOINED: 'member_joined'
};

// Get activities from localStorage
function getActivities() {
  try {
    const activities = localStorage.getItem('dashboard_activities');
    return activities ? JSON.parse(activities) : [];
  } catch (err) {
    console.error('Error loading activities:', err);
    return [];
  }
}

// Save activities to localStorage
function saveActivities(activities) {
  try {
    // Keep only last 100 activities
    const limitedActivities = activities.slice(-100);
    localStorage.setItem('dashboard_activities', JSON.stringify(limitedActivities));
  } catch (err) {
    console.error('Error saving activities:', err);
  }
}

// Add a new activity
function addActivity(type, details) {
  const activities = getActivities();
  const activity = {
    id: Date.now() + Math.random(),
    type,
    details,
    timestamp: new Date().toISOString(),
    user: user ? { id: user.id, name: user.name } : null
  };
  activities.push(activity);
  saveActivities(activities);
  return activity;
}

// Format timestamp for display
function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Get activity icon
function getActivityIcon(type) {
  const icons = {
    [ACTIVITY_TYPES.TASK_CREATED]: '✨',
    [ACTIVITY_TYPES.TASK_UPDATED]: '✏️',
    [ACTIVITY_TYPES.TASK_DELETED]: '🗑️',
    [ACTIVITY_TYPES.TASK_STATUS_CHANGED]: '🔄',
    [ACTIVITY_TYPES.TEAM_CREATED]: '👥',
    [ACTIVITY_TYPES.MEMBER_JOINED]: '➕'
  };
  return icons[type] || '📌';
}

// Get activity color class
function getActivityColorClass(type) {
  const colors = {
    [ACTIVITY_TYPES.TASK_CREATED]: 'activity-task-created',
    [ACTIVITY_TYPES.TASK_UPDATED]: 'activity-task-updated',
    [ACTIVITY_TYPES.TASK_DELETED]: 'activity-task-deleted',
    [ACTIVITY_TYPES.TASK_STATUS_CHANGED]: 'activity-status-changed',
    [ACTIVITY_TYPES.TEAM_CREATED]: 'activity-team-created',
    [ACTIVITY_TYPES.MEMBER_JOINED]: 'activity-member-joined'
  };
  return colors[type] || '';
}

// Load and display activity feed
async function loadActivityFeed() {
  const activityFeed = document.getElementById('activityFeed');
  if (!activityFeed) return;

  try {
    const activities = getActivities();
    
    if (activities.length === 0) {
      activityFeed.innerHTML = '<div class="activity-empty">No activity yet. Start creating teams and tasks!</div>';
      return;
    }

    // Sort by timestamp (newest first)
    const sortedActivities = [...activities].sort((a, b) => 
      new Date(b.timestamp) - new Date(a.timestamp)
    );

    activityFeed.innerHTML = '';
    
    sortedActivities.slice(0, 50).forEach((activity, index) => {
      const activityItem = document.createElement('div');
      activityItem.className = `activity-item ${getActivityColorClass(activity.type)}`;
      activityItem.style.animationDelay = `${index * 0.05}s`;
      
      let message = '';
      switch (activity.type) {
        case ACTIVITY_TYPES.TASK_CREATED:
          message = `<strong>${activity.user?.name || 'Someone'}</strong> created task <strong>"${activity.details.taskTitle || 'Untitled'}"</strong>`;
          if (activity.details.teamName) {
            message += ` in team <strong>${activity.details.teamName}</strong>`;
          }
          break;
        case ACTIVITY_TYPES.TASK_UPDATED:
          message = `<strong>${activity.user?.name || 'Someone'}</strong> updated task <strong>"${activity.details.taskTitle || 'Untitled'}"</strong>`;
          break;
        case ACTIVITY_TYPES.TASK_DELETED:
          message = `<strong>${activity.user?.name || 'Someone'}</strong> deleted task <strong>"${activity.details.taskTitle || 'Untitled'}"</strong>`;
          break;
        case ACTIVITY_TYPES.TASK_STATUS_CHANGED:
          message = `<strong>${activity.user?.name || 'Someone'}</strong> changed task <strong>"${activity.details.taskTitle || 'Untitled'}"</strong> status to <strong>${activity.details.newStatus || 'Unknown'}</strong>`;
          break;
        case ACTIVITY_TYPES.TEAM_CREATED:
          message = `<strong>${activity.user?.name || 'Someone'}</strong> created team <strong>"${activity.details.teamName || 'Untitled'}"</strong>`;
          break;
        case ACTIVITY_TYPES.MEMBER_JOINED:
          message = `<strong>${activity.details.memberName || 'Someone'}</strong> joined team <strong>"${activity.details.teamName || 'Untitled'}"</strong>`;
          break;
        default:
          message = 'Activity occurred';
      }

      activityItem.innerHTML = `
        <div class="activity-icon">${getActivityIcon(activity.type)}</div>
        <div class="activity-content">
          <div class="activity-message">${message}</div>
          <div class="activity-time">${formatTimestamp(activity.timestamp)}</div>
        </div>
      `;
      
      activityFeed.appendChild(activityItem);
    });
  } catch (err) {
    console.error('Error loading activity feed:', err);
    activityFeed.innerHTML = '<div class="activity-error">Error loading activity feed</div>';
  }
}

// Clear activity history
function clearActivityHistory() {
  if (confirm('Are you sure you want to clear all activity history?')) {
    localStorage.removeItem('dashboard_activities');
    loadActivityFeed();
  }
}

// Setup clear activity button
function setupActivityFeed() {
  const clearBtn = document.getElementById('clearActivityBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', clearActivityHistory);
  }
  loadActivityFeed();
}

// load teams and populate dropdowns - called on page load
async function refreshTeamsAndSelect(){
  const teamList = document.getElementById('teamList');
  const selectTeam = document.getElementById('selectTeam');
  const assignUser = document.getElementById('assignUser');

  // show loading state
  if (teamList) teamList.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-light);">Loading teams...</div>';
  if (selectTeam) selectTeam.innerHTML = '<option value="">Loading...</option>';
  
  try {
    const data = await window.api.getTeamsForUser(user ? user.id : null);

    if (teamList) teamList.innerHTML = '';
    if (selectTeam) selectTeam.innerHTML = '<option value="">Select a team</option>';

    if (data.teams && data.teams.length > 0) {
      data.teams.forEach(t => {
        if (teamList) {
          const d = document.createElement('div');
          d.className = 'team-card';
          d.innerHTML = `<h4>${t.name}</h4><p>Code: ${t.code || 'N/A'}</p><p>Team ID: ${t.id}</p>
            <a href="team.html?teamId=${t.id}" style="display: inline-block; margin-top: 0.5rem; color: #6366f1; text-decoration: none; font-weight: 600; transition: all 0.3s ease;">View Team →</a>`;
          teamList.appendChild(d);
        }
        if (selectTeam) {
          const opt = document.createElement('option');
          opt.value = t.id;
          opt.textContent = `${t.name} (${t.code || t.id})`;
          selectTeam.appendChild(opt);
        }
      });
    } else {
      if (teamList) teamList.innerHTML = '<p style="text-align: center; color: var(--text-light);">No teams yet. Create one below!</p>';
    }

    // load users for assignment dropdown - separate call
    try {
      // Use the same API_BASE as defined in api.js
      const API_BASE = "https://backend-host-ykn3.onrender.com/api";
      const usersRes = await fetch(`${API_BASE}/users`);
      if (!usersRes.ok) throw new Error('Failed to fetch users');
      const usersData = await usersRes.json();
      if (assignUser && usersData.users) {
        assignUser.innerHTML = '<option value="">Unassigned</option>';
        usersData.users.forEach(u => {
          const opt = document.createElement('option');
          opt.value = u.id;
          opt.textContent = u.name;
          assignUser.appendChild(opt);
        });
      }
    } catch (err) {
      console.error('Could not load users:', err);
    }

  } catch (err) {
    console.error('Could not load teams/users:', err);
    if (teamList) teamList.innerHTML = '<p style="text-align: center; color: var(--danger);">Error loading teams</p>';
  }
}

// Track new members joining teams
let previousMemberCounts = {};

async function checkForNewMembers(teams) {
  for (const team of teams) {
    try {
      const membersData = await window.api.getTeamMembers(team.id);
      const currentCount = membersData.members?.length || 0;
      const previousCount = previousMemberCounts[team.id] || 0;
      
      if (currentCount > previousCount && previousCount > 0) {
        // New members joined
        const newMembers = membersData.members.slice(previousCount);
        newMembers.forEach(member => {
          addActivity(ACTIVITY_TYPES.MEMBER_JOINED, {
            memberName: member.name,
            teamName: team.name,
            teamId: team.id
          });
        });
        loadActivityFeed();
      }
      
      previousMemberCounts[team.id] = currentCount;
    } catch (err) {
      console.error(`Error checking members for team ${team.id}:`, err);
    }
  }
}

// Load dashboard statistics - aggregates data from all teams
async function loadDashboardStats() {
  try {
    const data = await window.api.getTeamsForUser(user ? user.id : null);
    const teams = data.teams || [];
    
    // Check for new members (only if activity tracking is initialized)
    if (typeof checkForNewMembers !== 'undefined') {
      await checkForNewMembers(teams);
    }
    
    // Count teams
    const totalTeams = teams.length;
    document.getElementById('totalTeamsStat').textContent = totalTeams;
    
    // Aggregate task statistics across all teams
    let totalTasks = 0;
    let pendingTasks = 0;
    let completedTasks = 0;
    
    // Load stats for each team - loop through all teams
    for (const team of teams) {
      try {
        const stats = await window.api.getTeamStats(team.id);
        totalTasks += stats.totalTasks || 0;
        pendingTasks += stats.tasksByStatus?.Pending || 0;
        completedTasks += stats.tasksByStatus?.Completed || 0;
      } catch (err) {
        console.error(`Error loading stats for team ${team.id}:`, err);
      }
    }
    
    // update stat displays
    document.getElementById('totalTasksStat').textContent = totalTasks;
    document.getElementById('pendingTasksStat').textContent = pendingTasks;
    document.getElementById('completedTasksStat').textContent = completedTasks;
    
    // Animate counters for better UX
    animateCounter('totalTeamsStat', totalTeams);
    animateCounter('totalTasksStat', totalTasks);
    animateCounter('pendingTasksStat', pendingTasks);
    animateCounter('completedTasksStat', completedTasks);
  } catch (err) {
    console.error('Error loading dashboard stats:', err);
  }
}

// Animate counter from 0 to target value
function animateCounter(elementId, target) {
  const element = document.getElementById(elementId);
  if (!element) return;
  
  const duration = 1000;
  const start = 0;
  const increment = target / (duration / 16); // 60fps
  let current = start;
  
  const timer = setInterval(() => {
    current += increment;
    if (current >= target) {
      element.textContent = target;
      clearInterval(timer);
    } else {
      element.textContent = Math.floor(current);
    }
  }, 16);
}

// Load upcoming tasks (tasks with due dates in the next 7 days)
async function loadUpcomingTasks() {
  const upcomingContainer = document.getElementById('upcomingTasks');
  if (!upcomingContainer) return;
  
  try {
    const data = await window.api.getTeamsForUser(user ? user.id : null);
    const teams = data.teams || [];
    
    const upcomingTasks = [];
    const today = new Date();
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    
    // Collect tasks from all teams
    for (const team of teams) {
      try {
        const tasksData = await window.api.getTasksByTeam(team.id);
        if (tasksData.tasks) {
          tasksData.tasks.forEach(task => {
            if (task.due_date && task.status !== 'Completed') {
              const dueDate = new Date(task.due_date);
              if (dueDate >= today && dueDate <= nextWeek) {
                upcomingTasks.push({
                  ...task,
                  teamName: team.name
                });
              }
            }
          });
        }
      } catch (err) {
        console.error(`Error loading tasks for team ${team.id}:`, err);
      }
    }
    
    // Sort by due date
    upcomingTasks.sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
    
    // Display upcoming tasks
    if (upcomingTasks.length === 0) {
      upcomingContainer.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 2rem;">No upcoming tasks in the next 7 days</p>';
      return;
    }
    
    upcomingContainer.innerHTML = '';
    upcomingTasks.slice(0, 5).forEach(task => {
      const item = document.createElement('div');
      item.className = 'upcoming-task-item';
      const dueDate = new Date(task.due_date);
      const daysUntil = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
      const status = (task.status || 'Pending').toLowerCase().replace(' ', '-');
      const statusClass = status === 'in-progress' ? 'status-in-progress' : `status-${status}`;
      
      item.innerHTML = `
        <div class="task-title">${task.title}</div>
        <div class="task-meta">
          <span><strong>Team:</strong> ${task.teamName}</span>
          <span><strong>Due:</strong> ${dueDate.toLocaleDateString()}</span>
          <span><strong>Days:</strong> ${daysUntil} day${daysUntil !== 1 ? 's' : ''}</span>
          <span class="status-badge ${statusClass}">${task.status || 'Pending'}</span>
        </div>
      `;
      upcomingContainer.appendChild(item);
    });
    
    if (upcomingTasks.length > 5) {
      const more = document.createElement('p');
      more.style.textAlign = 'center';
      more.style.color = 'var(--text-light)';
      more.style.marginTop = '1rem';
      more.textContent = `+ ${upcomingTasks.length - 5} more upcoming tasks`;
      upcomingContainer.appendChild(more);
    }
  } catch (err) {
    console.error('Error loading upcoming tasks:', err);
    upcomingContainer.innerHTML = '<p style="text-align: center; color: var(--danger);">Error loading upcoming tasks</p>';
  }
}

// Toggle form visibility
function setupFormToggles() {
  const toggleTeamForm = document.getElementById('toggleTeamForm');
  const createTeamSection = document.getElementById('createTeamSection');
  const toggleTaskForm = document.getElementById('toggleTaskForm');
  const createTaskSection = document.getElementById('createTaskSection');
  
  if (toggleTeamForm && createTeamSection) {
    toggleTeamForm.addEventListener('click', () => {
      const isVisible = createTeamSection.style.display !== 'none';
      createTeamSection.style.display = isVisible ? 'none' : 'block';
      // Update button text preserving emoji
      toggleTeamForm.textContent = isVisible ? '➕ Add Team' : '❌ Cancel';
    });
  }
  
  if (toggleTaskForm && createTaskSection) {
    toggleTaskForm.addEventListener('click', () => {
      const isVisible = createTaskSection.style.display !== 'none';
      createTaskSection.style.display = isVisible ? 'none' : 'block';
      // Update button text preserving emoji
      toggleTaskForm.textContent = isVisible ? '➕ Add Task' : '❌ Cancel';
    });
  }
  
  // Quick create team button
  const quickCreateTeam = document.getElementById('quickCreateTeam');
  if (quickCreateTeam && toggleTeamForm) {
    quickCreateTeam.addEventListener('click', () => {
      if (createTeamSection && createTeamSection.style.display === 'none') {
        toggleTeamForm.click();
      }
      document.getElementById('teamName')?.focus();
    });
  }
}

// Setup form handlers when DOM is ready
function setupFormHandlers() {
  // create team form
  const createTeamForm = document.getElementById('createTeamForm');
  if (createTeamForm) {
    createTeamForm.addEventListener('submit', async e => {
      e.preventDefault();
      
      if (!user) {
        alert('Please login first');
        const currentPath = window.location.pathname;
        if (currentPath.includes('/frontend/')) {
          location.href = '../index.html';
        } else {
          location.href = 'index.html';
        }
        return;
      }
      
      const teamName = document.getElementById('teamName').value.trim();
      if (!teamName) {
        alert('Please enter a team name');
        return;
      }
      
      const submitBtn = createTeamForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating...';
      
      try {
        const resp = await window.api.createTeam(teamName, user.id);
        submitBtn.textContent = 'Created!';
        
        // Track activity
        addActivity(ACTIVITY_TYPES.TEAM_CREATED, {
          teamName: teamName,
          teamId: resp.team?.id
        });
        loadActivityFeed();
        
        document.getElementById('teamName').value = '';
        setTimeout(() => {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
          refreshTeamsAndSelect();
          loadDashboardStats();
          const createTeamSection = document.getElementById('createTeamSection');
          const toggleTeamForm = document.getElementById('toggleTeamForm');
          if (createTeamSection) createTeamSection.style.display = 'none';
          if (toggleTeamForm) toggleTeamForm.textContent = '➕ Add Team';
        }, 1000);
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        alert(err.message || 'Create team failed');
      }
    });
  }

  // create task form
  const taskForm = document.getElementById('taskForm');
  if (taskForm) {
    taskForm.addEventListener('submit', async e => {
      e.preventDefault();
      
      const title = document.getElementById('taskTitle').value.trim();
      const description = document.getElementById('taskDesc').value.trim();
      const team_Id = document.getElementById('selectTeam').value;
      const assigned_to = document.getElementById('assignUser').value || null;
      const due_date = document.getElementById('taskDue').value || null;
      
      if (!team_Id) {
        alert('Please select a team first');
        return;
      }
      
      const submitBtn = taskForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating...';
      
      const status = document.getElementById('taskStatus').value;
      
      try {
        const res = await window.api.createTask({
          team_id: parseInt(team_Id, 10),
          title,
          description,
          assigned_to: assigned_to ? parseInt(assigned_to, 10) : null,
          due_date,
          status: status || 'Pending'
        });
        submitBtn.textContent = 'Created!';
        
        // Track activity
        const selectedTeamName = document.getElementById('selectTeam').options[document.getElementById('selectTeam').selectedIndex]?.text || 'Unknown Team';
        addActivity(ACTIVITY_TYPES.TASK_CREATED, {
          taskTitle: title,
          taskId: res.task?.id,
          teamName: selectedTeamName.split(' (')[0],
          status: status || 'Pending'
        });
        loadActivityFeed();
        
        loadTasks(team_Id);
        loadDashboardStats();
        loadUpcomingTasks();
        taskForm.reset();
        document.getElementById('taskStatus').value = 'Pending';
        setTimeout(() => {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
          const createTaskSection = document.getElementById('createTaskSection');
          const toggleTaskForm = document.getElementById('toggleTaskForm');
          if (createTaskSection) createTaskSection.style.display = 'none';
          if (toggleTaskForm) toggleTaskForm.textContent = '➕ Add Task';
        }, 1000);
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        alert(err.message || 'Task create failed');
      }
    });
  }

  // Setup event listeners for dropdowns
  const selectTeam = document.getElementById('selectTeam');
  if (selectTeam) {
    selectTeam.addEventListener('change', (e) => {
      loadTasks(e.target.value);
      loadUpcomingTasks();
    });
  }

  const filterStatus = document.getElementById('filterStatus');
  if (filterStatus) {
    filterStatus.addEventListener('change', (e) => {
      const teamId = document.getElementById('selectTeam')?.value;
      if (teamId) {
        loadTasks(teamId);
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Only initialize dashboard if user is logged in
  let user;
  try {
    const userData = sessionStorage.getItem('user');
    user = userData ? JSON.parse(userData) : null;
  } catch (err) {
    console.error('Error parsing user data:', err);
    user = null;
  }
  
  if (user) {
    refreshTeamsAndSelect();
    loadDashboardStats();
    loadUpcomingTasks();
    setupFormToggles();
    setupFormHandlers();
    setupActivityFeed();
  }
});

// load tasks for selected team - displays in task list
async function loadTasks(teamId){
  if (!teamId) {
    const ul = document.getElementById('taskList');
    if (ul) ul.innerHTML = '<li style="text-align: center; color: var(--text-light);">Select a team to view tasks</li>';
    return;
  }
  
  const ul = document.getElementById('taskList');
  if (ul) ul.innerHTML = '<li style="text-align: center; padding: 2rem; color: var(--text-light);">Loading tasks...</li>';
  
  try {
    const data = await window.api.getTasksByTeam(teamId);
    ul.innerHTML = '';
    
    // Group tasks by status - organize them
    const tasksByStatus = {
      'Pending': [],
      'In Progress': [],
      'Completed': []
    };
    
    if (data.tasks && data.tasks.length > 0) {
      data.tasks.forEach(t => {
        const status = t.status || 'Pending';
        if (tasksByStatus[status]) {
          tasksByStatus[status].push(t);
        } else {
          tasksByStatus['Pending'].push(t);
        }
      });
      
      // Get filter value
      const filterStatus = document.getElementById('filterStatus')?.value || 'all';
      
      // Display tasks grouped by status
      ['Pending', 'In Progress', 'Completed'].forEach(status => {
        // Apply filter
        if (filterStatus !== 'all' && filterStatus !== status) {
          return;
        }
        
        if (tasksByStatus[status].length > 0) {
          const statusHeader = document.createElement('li');
          statusHeader.className = 'task-status-header';
          statusHeader.innerHTML = `<h4 style="margin: 1.5rem 0 1rem 0; color: var(--text); font-size: 1.2rem; font-weight: 700;">${status} (${tasksByStatus[status].length})</h4>`;
          ul.appendChild(statusHeader);
          
          tasksByStatus[status].forEach(t => {
            const li = document.createElement('li');
            li.className = 'task-item';
            li.dataset.taskId = t.id;
            const status = (t.status || 'Pending').toLowerCase().replace(' ', '-');
            let statusClass = status === 'in-progress' ? 'status-in-progress' : `status-${status}`;
            const statusBadge = `<span class="status-badge ${statusClass}">${t.status || 'Pending'}</span>`;
            
            li.innerHTML = `
              <div style="display: flex; justify-content: space-between; align-items: start; gap: 1rem;">
                <div style="flex: 1;">
                  <strong>${t.title}</strong>
                  ${t.description ? `<div style="margin-top: 0.5rem;">${t.description}</div>` : ''}
                  <div style="margin-top: 0.75rem; display: flex; gap: 1.5rem; flex-wrap: wrap; font-size: 0.9rem;">
                    <div><strong>Assigned:</strong> ${t.assigned_name || 'Unassigned'}</div>
                    <div><strong>Due:</strong> ${t.due_date ? new Date(t.due_date).toLocaleDateString() : 'No due date'}</div>
                  </div>
                  <div style="margin-top: 0.75rem;">${statusBadge}</div>
                </div>
                <div style="display: flex; gap: 0.5rem; flex-direction: column;">
                  <button class="btn-small" onclick="editTask(${t.id}, '${t.title.replace(/'/g, "\\'")}', '${(t.description || '').replace(/'/g, "\\'")}', ${t.assigned_to || 'null'}, '${t.due_date || ''}', '${t.status || 'Pending'}')" style="font-size: 0.8rem; padding: 0.5rem 1rem;">Edit</button>
                  <button class="btn-small" onclick="deleteTaskHandler(${t.id}, '${t.title.replace(/'/g, "\\'")}')" style="font-size: 0.8rem; padding: 0.5rem 1rem; background: var(--danger);">Delete</button>
                </div>
              </div>
            `;
            ul.appendChild(li);
          });
        }
      });
    } else {
      ul.innerHTML = '<li style="text-align: center; color: var(--text-light);">No tasks yet. Create one below!</li>';
    }
  } catch (err) {
    console.error('Load tasks error', err);
    const ul = document.getElementById('taskList');
    if (ul) ul.innerHTML = '<li style="color: var(--danger);">Error loading tasks</li>';
  }
}

// Edit task handler - exposed to global scope for onclick handlers
// using prompts for now, could make a modal later
window.editTask = async function(id, title, description, assignedTo, dueDate, status) {
  // Escape HTML entities for display in prompt
  const escapeHtml = (text) => {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  };
  
  const newTitle = prompt('Task Title:', escapeHtml(title));
  if (newTitle === null || !newTitle.trim()) return;
  
  const newDescription = prompt('Description:', escapeHtml(description || ''));
  if (newDescription === null) return;
  
  let newStatus = prompt('Status (Pending, In Progress, Completed):', status);
  if (newStatus === null) return;
  newStatus = newStatus.trim();
  
  if (!['Pending', 'In Progress', 'Completed'].includes(newStatus)) {
    alert('Status must be: Pending, In Progress, or Completed');
    return;
  }
  
  let newDueDate = prompt('Due Date (YYYY-MM-DD) or leave empty:', dueDate || '');
  if (newDueDate === null) return;
  newDueDate = newDueDate.trim();
  
  try {
    await window.api.updateTask(id, {
      title: newTitle.trim(),
      description: newDescription.trim(),
      status: newStatus,
      due_date: newDueDate || null
    });
    
    // Track activity - check if status changed
    const wasStatusChange = newStatus !== status;
    if (wasStatusChange) {
      addActivity(ACTIVITY_TYPES.TASK_STATUS_CHANGED, {
        taskTitle: newTitle.trim(),
        taskId: id,
        oldStatus: status,
        newStatus: newStatus
      });
    } else {
      addActivity(ACTIVITY_TYPES.TASK_UPDATED, {
        taskTitle: newTitle.trim(),
        taskId: id
      });
    }
    loadActivityFeed();
    
    // refresh the task list
    const teamId = document.getElementById('selectTeam')?.value;
    if (teamId) {
      loadTasks(teamId);
      loadDashboardStats();
      loadUpcomingTasks();
    }
  } catch (err) {
    alert(err.message || 'Failed to update task');
  }
};

// Delete task handler - exposed to global scope for onclick handlers
window.deleteTaskHandler = async function(id, title) {
  if (!confirm('Are you sure you want to delete this task?')) return;
  
  try {
    // Get task title before deleting for activity log
    const taskTitle = title || 'Untitled Task';
    
    await window.api.deleteTask(id);
    
    // Track activity for deletion
    addActivity(ACTIVITY_TYPES.TASK_DELETED, {
      taskTitle: taskTitle,
      taskId: id
    });
    loadActivityFeed();
    
    // refresh everything
    const teamId = document.getElementById('selectTeam')?.value;
    if (teamId) {
      loadTasks(teamId);
      loadDashboardStats();
      loadUpcomingTasks();
    }
  } catch (err) {
    alert(err.message || 'Failed to delete task');
  }
};
