'use client';
import { FormEvent, useRef, useState } from 'react';
type Member = {
  id: string;
  email: string;
  name: string;
  active: number;
  access_type: string;
  expires_at: string;
  notes: string;
  created_at: string;
  updated_at: string;
  last_login_at: string;
  login_count: number;
};
const blank = {
  id: '',
  email: '',
  name: '',
  active: 1,
  access_type: 'permanent',
  expires_at: '',
  notes: '',
  created_at: '',
  updated_at: '',
  last_login_at: '',
  login_count: 0,
};
export default function PremiumMemberManager({
  initialMembers,
}: {
  initialMembers: Member[];
}) {
  const [members, setMembers] = useState(initialMembers),
    [editing, setEditing] = useState<Member | null>(null),
    [confirmingRemoveId, setConfirmingRemoveId] = useState<string | null>(null),
    [message, setMessage] = useState(''),
    [messageType, setMessageType] = useState<'info' | 'success' | 'error'>('info'),
    [busy, setBusy] = useState(false),
    formRef = useRef<HTMLFormElement | null>(null),
    passwordInputRef = useRef<HTMLInputElement | null>(null),
    value = editing || blank;

  function startEditing(member: Member) {
    setEditing(member);
    setConfirmingRemoveId(null);
    setMessage('');
    setMessageType('info');
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      passwordInputRef.current?.focus({ preventScroll: true });
    });
  }

  async function reload() {
    const response = await fetch('/api/admin/bank-premium-members', {
      cache: 'no-store',
    });
    let result: any = null;
    try {
      result = await response.json();
    } catch {
      result = null;
    }
    if (!response.ok) {
      throw new Error(result?.error || 'Could not refresh the premium member list.');
    }
    setMembers(Array.isArray(result?.members) ? result.members : []);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessageType('info');
    setMessage('Saving premium member…');
    const form = event.currentTarget,
      data = Object.fromEntries(new FormData(form).entries()) as any,
      isUpdating = Boolean(data.id),
      rawPassword = typeof data.password === 'string' ? data.password : '',
      hasNewPassword = rawPassword.trim().length > 0;
    if (rawPassword.length > 0 && !hasNewPassword) {
      setMessageType('error');
      setMessage('Password cannot be only whitespace.');
      setBusy(false);
      return;
    }
    if (hasNewPassword && rawPassword.trim().length < 8) {
      setMessageType('error');
      setMessage('Use a password with at least 8 characters.');
      setBusy(false);
      return;
    }
    data.active = data.active === 'on';
    try {
      const response = await fetch('/api/admin/bank-premium-members', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      });
      let result: any = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }
      if (!response.ok)
        throw new Error(result?.error || 'Could not save the member.');
      await reload();
      setEditing(null);
      form.reset();
      setMessageType('success');
      if (isUpdating && hasNewPassword) {
        setMessage(
          'Premium member updated and password reset. Existing sessions were signed out.',
        );
      } else {
        setMessage(
          data.active
            ? 'Premium member saved and access is active.'
            : 'Premium member saved as inactive.',
        );
      }
    } catch (error) {
      setMessageType('error');
      setMessage(
        error instanceof Error ? error.message : 'Could not save the member.',
      );
    } finally {
      setBusy(false);
    }
  }
  async function toggle(member: Member) {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch('/api/admin/bank-premium-members', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...member, active: !member.active }),
      });
      let result: any = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }
      if (!response.ok) {
        throw new Error(result?.error || 'Could not update member status.');
      }
      await reload();
      setMessageType('success');
      setMessage(
        member.active
          ? `${member.name}'s access was deactivated.`
          : `${member.name}'s access was activated.`,
      );
    } catch (error) {
      setMessageType('error');
      setMessage(
        error instanceof Error ? error.message : 'Could not update member status.',
      );
    } finally {
      setBusy(false);
    }
  }
  function requestRemove(member: Member) {
    if (busy) return;
    setConfirmingRemoveId(member.id);
    setMessageType('info');
    setMessage(
      `Confirm removal of ${member.name}? Their premium access will stop immediately.`,
    );
  }
  async function confirmRemove(member: Member) {
    if (busy) return;
    setBusy(true);
    setMessageType('info');
    setMessage(`Removing ${member.name}…`);
    try {
      const response = await fetch(
        `/api/admin/bank-premium-members?id=${encodeURIComponent(member.id)}`,
        { method: 'DELETE' },
      );
      let result: any = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }
      if (!response.ok || !result?.deleted) {
        throw new Error(result?.error || 'Failed to remove premium member.');
      }
      setConfirmingRemoveId(null);
      if (editing?.id === member.id) setEditing(null);
      await reload();
      setMessageType('success');
      setMessage(`${member.name} was removed.`);
    } catch (error) {
      setMessageType('error');
      setMessage(
        error instanceof Error ? error.message : 'Failed to remove premium member.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="premiumAdmin">
      <div className="premiumAdminHeading">
        <div>
          <p className="eyebrow gold">DIRECTORY-WIDE ACCESS</p>
          <h2>Premium members</h2>
          <p>
            Create individual login accounts that can open every protected bank
            report.
          </p>
        </div>
        <span>{members.filter((x) => x.active).length} active</span>
      </div>
      <div className="premiumAdminGrid">
        <form ref={formRef} key={value.id || 'new'} onSubmit={save}>
          <h3>
            {editing
              ? `Edit Premium Member — ${editing.name}`
              : 'Add Premium Member'}
          </h3>
          {editing?.id && <input type="hidden" name="id" value={editing.id} />}
          <label>
            Member name
            <input name="name" defaultValue={value.name} required />
          </label>
          <label>
            Login email
            <input
              name="email"
              type="email"
              defaultValue={value.email}
              required
            />
          </label>
          <label>
            {editing
              ? 'New password (leave blank to keep current password)'
              : 'Password'}
            <input
              ref={passwordInputRef}
              name="password"
              type="password"
              minLength={8}
              required={!editing}
              autoComplete="new-password"
            />
            <small>
              At least 8 characters. Passwords are securely protected and cannot
              be viewed later.
            </small>
          </label>
          <div className="premiumAdminTwo">
            <label>
              Access type
              <select name="access_type" defaultValue={value.access_type}>
                <option value="permanent">Permanent until deactivated</option>
                <option value="temporary">Temporary</option>
              </select>
            </label>
            <label>
              Expiration date
              <input
                name="expires_at"
                type="datetime-local"
                defaultValue={value.expires_at?.slice(0, 16)}
              />
            </label>
          </div>
          <label>
            Private notes
            <textarea name="notes" rows={3} defaultValue={value.notes} />
          </label>
          <label className="premiumActive">
            <input
              name="active"
              type="checkbox"
              defaultChecked={Boolean(value.active)}
            />{' '}
            Account is active
          </label>
          <div>
            <button type="submit" className="primary" disabled={busy}>
              {busy
                ? 'Saving…'
                : editing
                  ? 'Save member changes'
                  : 'Create premium member'}
            </button>
            {editing && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setEditing(null);
                  setMessage('');
                }}
              >
                Cancel
              </button>
            )}
          </div>
          {message && (
            <p
              role={messageType === 'error' ? 'alert' : 'status'}
              className="adminSaveMessage"
              style={
                messageType === 'error'
                  ? { color: '#b91c1c', fontWeight: 600 }
                  : messageType === 'success'
                    ? { color: '#047857', fontWeight: 600 }
                    : undefined
              }
            >
              {message}
            </p>
          )}
        </form>
        <div className="premiumMemberList">
          {members.length === 0 ? (
            <div className="emptyState">
              <b>No premium members yet</b>
              <p>Create the first account using the form.</p>
            </div>
          ) : (
            members.map((member) => {
              const isEditingThis = editing?.id === member.id;
              return (
                <article
                  key={member.id}
                  style={
                    isEditingThis
                      ? {
                          borderColor: '#c69b46',
                          boxShadow: '0 0 0 2px rgba(198, 155, 70, 0.25)',
                          backgroundColor: '#fffdf7',
                        }
                      : undefined
                  }
                >
                  <div>
                    <b>
                      {member.name}{' '}
                      {isEditingThis && (
                        <span
                          style={{
                            display: 'inline-block',
                            marginLeft: '6px',
                            padding: '1px 7px',
                            fontSize: '11px',
                            fontWeight: 700,
                            borderRadius: '999px',
                            backgroundColor: '#c69b46',
                            color: '#ffffff',
                            verticalAlign: 'middle',
                          }}
                        >
                          Editing
                        </span>
                      )}
                    </b>
                    <span>{member.email}</span>
                    <small>
                      {member.access_type === 'permanent'
                        ? 'Permanent access'
                        : `Expires ${new Date(member.expires_at).toLocaleString('en-US')}`}{' '}
                      · Logged in {member.login_count}{' '}
                      {member.login_count === 1 ? 'time' : 'times'}
                      {member.last_login_at
                        ? ` · Last ${new Date(member.last_login_at).toLocaleString('en-US')}`
                        : ''}
                    </small>
                  </div>
                  <i className={member.active ? 'active' : 'inactive'}>
                    {member.active ? 'Active' : 'Inactive'}
                  </i>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => toggle(member)}
                  >
                    {member.active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => startEditing(member)}
                  >
                    {isEditingThis ? 'Editing…' : 'Edit / reset password'}
                  </button>
                  {confirmingRemoveId === member.id ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        className="deleteButton"
                        onClick={() => confirmRemove(member)}
                      >
                        Confirm remove
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setConfirmingRemoveId(null);
                          setMessage('');
                        }}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      className="deleteButton"
                      onClick={() => requestRemove(member)}
                    >
                      Remove
                    </button>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
