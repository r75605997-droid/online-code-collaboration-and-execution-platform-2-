import { Crown, Users, Circle } from 'lucide-react';

export default function ParticipantPanel({ room, onlineUsers, currentUserId }) {
  const hostId = String(room?.host?._id || room?.host || '');
  const onlineMap = new Map(onlineUsers.map((u) => [String(u.userId), u]));

  const participants = room?.participants || [];

  return (
    <aside className="w-64 shrink-0 border-r border-white/10 bg-[#181526] text-white flex flex-col">
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-violet-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Participants
          </span>
        </div>
        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
          {onlineUsers.length} live
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {participants.map((entry) => {
          const member = entry.user;
          const memberId = String(member?._id || member);
          const liveInfo = onlineMap.get(memberId);
          const isOnline = Boolean(liveInfo);
          const isHost = memberId === hostId;
          const isMe = memberId === String(currentUserId);
          const cursorColor = liveInfo?.color || '#7C3AED';

          return (
            <div
              key={memberId}
              className={`rounded-xl border px-3 py-2.5 transition-colors ${
                isOnline
                  ? 'border-white/10 bg-white/5'
                  : 'border-white/5 bg-white/[0.02] opacity-60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="relative shrink-0">
                  <img
                    src={member?.avatar}
                    alt={member?.fullName}
                    className="h-8 w-8 rounded-full object-cover border"
                    style={{ borderColor: isOnline ? cursorColor : 'rgba(255,255,255,0.15)' }}
                  />
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#181526] ${
                      isOnline ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-white truncate">
                      {member?.fullName}
                      {isMe ? ' (You)' : ''}
                    </p>
                    {isHost && <Crown className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>@{member?.username}</span>
                    {isOnline && (
                      <span
                        className="inline-flex items-center gap-1 font-semibold"
                        style={{ color: cursorColor }}
                      >
                        <Circle className="h-2 w-2 fill-current" />
                        cursor
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
