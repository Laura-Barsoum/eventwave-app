// Event template function
function createEventCard(event) {
    const isBooked = event.booked || false;
    return `
        <div class="bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700 overflow-hidden" data-category="${event.category_id}">
            <div class="relative h-48 bg-gradient-to-br from-purple-600 to-orange-500">
                <div class="absolute inset-0 flex items-center justify-center">
                    <svg class="w-24 h-24 text-white/80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 14V9M12 14V9M15 14V9M20 21H4a1 1 0 01-1-1V6a1 1 0 011-1h3.697a1 1 0 00.964-.725l.145-.483A2 2 0 0110.697 2h2.606a2 2 0 011.891 1.292l.145.483A1 1 0 0016.303 5H20a1 1 0 011 1v14a1 1 0 01-1 1z"/>
                    </svg>
                </div>
                ${isBooked ? `
                    <div class="absolute top-4 right-4 bg-white dark:bg-gray-900 px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                        <svg class="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                        </svg>
                        <span class="text-xs font-semibold text-gray-900 dark:text-white">BOOKED</span>
                    </div>
                ` : ''}
                <div class="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/50 to-transparent"></div>
                <div class="absolute bottom-4 left-4 right-4">
                    <div class="flex items-center gap-2 text-white">
                        <span class="text-sm font-medium px-2 py-1 bg-black/30 rounded-full">
                            ${event.category_id === 1 ? 'Music' : 
                              event.category_id === 3 ? 'Tech' : 
                              event.category_id === 4 ? 'Art' : 
                              event.category_id === 5 ? 'Food & Drinks' : 'Event'}
                        </span>
                        <span class="text-sm font-medium px-2 py-1 bg-black/30 rounded-full">
                            $${event.price}
                        </span>
                    </div>
                </div>
            </div>
            <div class="p-6">
                <h3 class="text-xl font-bold mb-2 text-gray-900 dark:text-white">${event.title}</h3>
                <p class="text-gray-600 dark:text-gray-400 mb-4">${event.description}</p>
                <div class="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-2">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                    </svg>
                    ${new Date(event.date).toLocaleDateString()}
                </div>
                <div class="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-6">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                    </svg>
                    ${event.venue}
                </div>
                ${isBooked ? `
                    <button class="w-full py-2 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-lg font-medium">
                        View Ticket
                    </button>
                ` : `
                    <button onclick="bookEvent(${event.id})" class="w-full py-2 bg-gradient-to-r from-orange-500 to-purple-600 text-white rounded-lg font-medium hover:from-orange-600 hover:to-purple-700 transition-colors">
                        Book Now
                    </button>
                `}
            </div>
        </div>
    `;
}

// Initialize events
let events = [];

// Fetch events from backend
async function fetchEvents() {
    try {
        const response = await fetch('/api/events', {
            credentials: 'include'
        });
        events = await response.json();
        renderEvents(events);
    } catch (error) {
        console.error('Error fetching events:', error);
    }
}

// Render events
function renderEvents(eventsToRender) {
    // Clear all grids
    document.getElementById('all-events-grid').innerHTML = '';
    document.getElementById('music-events-grid').innerHTML = '';
    document.getElementById('tech-events-grid').innerHTML = '';
    document.getElementById('art-events-grid').innerHTML = '';
    document.getElementById('food-events-grid').innerHTML = '';

    // Hide all sections initially
    document.querySelectorAll('[id$="-events-section"]').forEach(section => {
        section.classList.add('hidden');
    });

    // Group events by category
    const musicEvents = eventsToRender.filter(event => event.category_id === 1);
    const techEvents = eventsToRender.filter(event => event.category_id === 3);
    const artEvents = eventsToRender.filter(event => event.category_id === 4);
    const foodEvents = eventsToRender.filter(event => event.category_id === 5);

    // Render events in their respective sections
    if (eventsToRender.length > 0) {
        document.getElementById('all-events-section').classList.remove('hidden');
        document.getElementById('all-events-grid').innerHTML = eventsToRender.map(event => createEventCard(event)).join('');
    }

    if (musicEvents.length > 0) {
        document.getElementById('music-events-section').classList.remove('hidden');
        document.getElementById('music-events-grid').innerHTML = musicEvents.map(event => createEventCard(event)).join('');
    }

    if (techEvents.length > 0) {
        document.getElementById('tech-events-section').classList.remove('hidden');
        document.getElementById('tech-events-grid').innerHTML = techEvents.map(event => createEventCard(event)).join('');
    }

    if (artEvents.length > 0) {
        document.getElementById('art-events-section').classList.remove('hidden');
        document.getElementById('art-events-grid').innerHTML = artEvents.map(event => createEventCard(event)).join('');
    }

    if (foodEvents.length > 0) {
        document.getElementById('food-events-section').classList.remove('hidden');
        document.getElementById('food-events-grid').innerHTML = foodEvents.map(event => createEventCard(event)).join('');
    }
}

// Search functionality
const searchInput = document.getElementById('search-events');
searchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    
    // If search is empty, show all events in their categories
    if (!searchTerm) {
        categoryButtons.forEach(btn => {
            if (btn.dataset.category === 'all') {
                btn.click();
            }
        });
        renderEvents(events);
        return;
    }

    // Filter events based on search term
    const filteredEvents = events.filter(event => 
        event.title.toLowerCase().includes(searchTerm) ||
        event.description.toLowerCase().includes(searchTerm) ||
        event.venue.toLowerCase().includes(searchTerm)
    );

    // Show only the sections that have matching events
    document.querySelectorAll('[id$="-events-section"]').forEach(section => {
        section.classList.add('hidden');
    });

    // Update category buttons to show search state
    categoryButtons.forEach(btn => {
        if (btn.dataset.category === 'all') {
            btn.classList.remove('bg-gradient-to-r', 'from-orange-500', 'to-purple-600', 'text-white');
            btn.classList.add('bg-gray-200', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300');
        }
    });

    if (filteredEvents.length > 0) {
        document.getElementById('all-events-section').classList.remove('hidden');
        document.getElementById('all-events-grid').innerHTML = filteredEvents.map(event => createEventCard(event)).join('');
    } else {
        document.getElementById('all-events-section').classList.remove('hidden');
        document.getElementById('all-events-grid').innerHTML = `
            <div class="col-span-full text-center py-12">
                <p class="text-gray-500 dark:text-gray-400">No events found matching "${searchTerm}"</p>
            </div>
        `;
    }
});

// Category filtering
const categoryButtons = document.querySelectorAll('.category-btn');
categoryButtons.forEach(button => {
    button.addEventListener('click', () => {
        const category = button.dataset.category;

        // Update active state
        categoryButtons.forEach(btn => {
            btn.classList.remove('bg-gradient-to-r', 'from-orange-500', 'to-purple-600', 'text-white');
            btn.classList.add('bg-gray-200', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300', 'hover:bg-gray-300', 'dark:hover:bg-gray-600');
        });
        
        button.classList.remove('bg-gray-200', 'dark:bg-gray-700', 'text-gray-700', 'dark:text-gray-300', 'hover:bg-gray-300', 'dark:hover:bg-gray-600');
        button.classList.add('bg-gradient-to-r', 'from-orange-500', 'to-purple-600', 'text-white');

        // Show/hide sections based on category
        document.querySelectorAll('[id$="-events-section"]').forEach(section => {
            if (category === 'all') {
                if (section.id === 'all-events-section') {
                    section.classList.remove('hidden');
                } else {
                    section.classList.add('hidden');
                }
            } else if (section.id === `${category}-events-section`) {
                section.classList.remove('hidden');
            } else {
                section.classList.add('hidden');
            }
        });
    });
});

// Booking functionality
async function bookEvent(eventId) {
    try {
        const response = await fetch('/api/events/book', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ eventId }),
            credentials: 'include'
        });

        if (response.ok) {
            // Update local events array
            events = events.map(event => 
                event.id === eventId 
                    ? { ...event, booked: true }
                    : event
            );
            
            // Show success modal
            document.getElementById('booking-modal').classList.remove('hidden');
            
            // Re-render events with updated state
            renderEvents(events);
        } else {
            const error = await response.json();
            alert(error.message || 'Failed to book event');
        }
    } catch (error) {
        console.error('Error booking event:', error);
        alert('Failed to book event');
    }
}

function closeBookingModal() {
    document.getElementById('booking-modal').classList.add('hidden');
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchEvents();
    
    // Auto-refresh events every 60 seconds to catch admin changes
    setInterval(fetchEvents, 60000);
}); 