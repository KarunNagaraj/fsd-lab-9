async function fetchUsers() {
  const res = await fetch('/api/users');
  const users = await res.json();
  const tbody = document.getElementById('usersBody');
  tbody.innerHTML = '';
  users.forEach(u => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="p-2">${u.id}</td>
      <td class="p-2">
        <img src="${u.profile_pic}" alt="profile" class="h-12 w-12 rounded-full object-cover border" />
      </td>
      <td class="p-2">${u.name}</td>
      <td class="p-2">${u.email}</td>
      <td class="p-2">${u.phone}</td>
      <td class="p-2">${new Date(u.created_at).toLocaleString()}</td>
      <td class="p-2">
        <button data-id="${u.id}" class="deleteBtn px-2 py-1 bg-red-600 text-white rounded">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  document.querySelectorAll('.deleteBtn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.getAttribute('data-id');
      if (!confirm('Delete user #' + id + '?')) return;
      const res = await fetch('/api/users/' + id, { method: 'DELETE' });
      const data = await res.json();
      alert(data.message || data.error || 'Done');
      fetchUsers();
    });
  });
}

document.getElementById('refreshBtn').addEventListener('click', fetchUsers);

document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);
  const res = await fetch('/api/users', { method: 'POST', body: fd });
  const msg = document.getElementById('registerMsg');
  if (res.ok) {
    msg.textContent = 'Registered successfully. Email confirmation sent if possible.';
    msg.className = 'text-green-700';
    form.reset();
    fetchUsers();
  } else {
    const data = await res.json().catch(() => ({}));
    msg.textContent = data.error || 'Failed to register';
    msg.className = 'text-red-700';
  }
});

document.getElementById('updateForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const id = form.id.value;
  if (!id) return;
  const fd = new FormData(form);
  fd.delete('id'); // not a field in DB
  const res = await fetch('/api/users/' + id, { method: 'PUT', body: fd });
  const msg = document.getElementById('updateMsg');
  if (res.ok) {
    msg.textContent = 'Updated successfully.';
    msg.className = 'text-green-700';
    form.reset();
    fetchUsers();
  } else {
    const data = await res.json().catch(() => ({}));
    msg.textContent = data.error || 'Failed to update';
    msg.className = 'text-red-700';
  }
});

// Initial load
fetchUsers();
