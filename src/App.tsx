import React, { useState, useEffect } from 'react';
import { Instagram, Youtube, Twitter, BookOpen, Settings, Plus, Trash2, Edit2, X, LogOut, Link as LinkIcon, Save } from 'lucide-react';
import fallbackData from './data.json';

type Profile = { name: string; bio: string; imageSrc: string };
type SocialLink = { id: string; label: string; href: string; iconType: string; iconBg: string };
type NewsItem = { id: string; category: string; categoryColor: string; title: string; time: string; imageSrc: string };

export default function App() {
  const [view, setView] = useState<'main' | 'login' | 'admin'>('main');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. 먼저 로컬 스토리지에서 데이터 확인 (Vercel 등에서 수정한 내용)
    const localData = localStorage.getItem('sns_profile_data');
    if (localData) {
      try {
        const parsed = JSON.parse(localData);
        setProfile(parsed.profile);
        setLinks(parsed.links);
        setNews(parsed.news);
        setLoading(false);
        return; // 로컬 데이터가 있으면 API 호출 생략
      } catch (e) {
        console.error("로컬 데이터 파싱 오류", e);
      }
    }

    // 2. 로컬 데이터가 없으면 서버 API 호출
    fetch('/api/data')
      .then(res => {
        if (!res.ok) throw new Error('API not available');
        return res.json();
      })
      .then(data => {
        setProfile(data.profile);
        setLinks(data.links);
        setNews(data.news);
        setLoading(false);
      })
      .catch(err => {
        console.warn("API 호출 실패, 기본 정적 데이터를 사용합니다.", err);
        setProfile(fallbackData.profile);
        setLinks(fallbackData.links);
        setNews(fallbackData.news);
        setLoading(false);
      });
  }, []);

  if (loading || !profile) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">데이터를 불러오는 중...</div>;
  }

  if (view === 'login') {
    return <LoginView onLogin={() => setView('admin')} onCancel={() => setView('main')} />;
  }

  if (view === 'admin') {
    return (
      <AdminView 
        initialProfile={profile} 
        initialLinks={links} 
        initialNews={news} 
        onSave={async (p: Profile, l: SocialLink[], n: NewsItem[]) => {
          try {
            const res = await fetch('/api/save', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ profile: p, links: l, news: n })
            });
            if (res.ok) {
              setProfile(p);
              setLinks(l);
              setNews(n);
              // 서버 저장 성공 시 로컬 스토리지 데이터 삭제 (최신 서버 데이터 사용)
              localStorage.removeItem('sns_profile_data');
              alert('성공적으로 저장되었습니다. (서버에 반영됨)');
            } else {
              throw new Error('API save failed');
            }
          } catch (e) {
            // Vercel 등 정적 호스팅 환경에서 API 호출 실패 시 로컬 스토리지에 저장
            setProfile(p);
            setLinks(l);
            setNews(n);
            try {
              localStorage.setItem('sns_profile_data', JSON.stringify({ profile: p, links: l, news: n }));
              alert('현재 기기의 브라우저에 임시 저장되었습니다.\n\n(Vercel 무료 버전은 서버 저장을 지원하지 않아, 다른 사람에게는 변경된 내용이 보이지 않습니다. 모든 사람에게 보이게 하려면 AI Studio에서 수정한 뒤 다시 Vercel로 배포해주세요.)');
            } catch (err) {
              console.error("로컬 스토리지 저장 실패:", err);
              alert('이미지 용량이 너무 커서 브라우저에 임시 저장할 수 없습니다. 더 작은 이미지를 사용해주세요.');
            }
          }
        }}
        onClose={() => setView('main')} 
      />
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen text-gray-900 selection:bg-pink-100 font-sans relative pb-20">
      <main className="max-w-md mx-auto min-h-screen flex flex-col p-6 space-y-8">
        {/* Header Section */}
        <header className="flex flex-col items-center text-center pt-8">
          <div className="relative w-32 h-32 mb-4">
            <div className="absolute inset-0 bg-gradient-to-tr from-pink-400 to-indigo-400 rounded-full animate-pulse"></div>
            <img 
              alt="Profile Portrait" 
              className="relative z-10 w-full h-full object-cover rounded-full border-4 border-white shadow-lg" 
              src={profile.imageSrc}
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=random&size=200`;
              }}
            />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-800">{profile.name}</h1>
          <p className="mt-2 text-sm text-gray-500 leading-relaxed max-w-[280px] w-full text-left whitespace-pre-wrap">
            {profile.bio}
          </p>
        </header>

        {/* SNS Links Section */}
        <section className="space-y-3">
          {links.map(link => (
            <SocialLinkItem key={link.id} link={link} />
          ))}
        </section>

        {/* Latest News Section */}
        <section className="mt-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">최신 소식</h2>
            <a className="text-sm font-medium text-indigo-600 hover:text-indigo-700" href="#">모두 보기</a>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {news.map(item => (
              <NewsCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-auto py-8 text-center">
          <p className="text-xs text-gray-400 tracking-wide">© 2024 {profile.name}. All rights reserved.</p>
        </footer>
      </main>

      {/* Admin Button */}
      <button 
        onClick={() => setView('login')}
        className="fixed bottom-6 right-6 p-3 bg-white rounded-full shadow-lg text-gray-600 hover:text-indigo-600 hover:shadow-xl transition-all"
        title="관리자 페이지"
      >
        <Settings className="w-6 h-6" />
      </button>
    </div>
  );
}

function SocialLinkItem({ link }: { link: SocialLink }) {
  const Icon = getIcon(link.iconType);
  return (
    <a 
      className="flex items-center justify-between p-4 glass-effect rounded-2xl shadow-sm transition-all active:scale-95 hover:bg-white/90" 
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
    >
      <div className="flex items-center space-x-4">
        <div className={`w-10 h-10 flex items-center justify-center rounded-xl text-white ${link.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className="font-medium text-gray-700">{link.label}</span>
      </div>
      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
    </a>
  );
}

function NewsCard({ item }: { item: NewsItem }) {
  return (
    <article className="bg-white p-3 rounded-2xl shadow-sm flex space-x-4">
      <div className="flex-shrink-0">
        <img 
          alt={item.title} 
          className="w-20 h-20 object-cover rounded-xl" 
          src={item.imageSrc} 
          referrerPolicy="no-referrer" 
          onError={(e) => {
            (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${item.id}/200/200`;
          }}
        />
      </div>
      <div className="flex flex-col justify-center overflow-hidden">
        <span className={`text-[10px] uppercase tracking-wider font-bold mb-1 ${item.categoryColor}`}>{item.category}</span>
        <h3 className="text-sm font-semibold text-gray-800 line-clamp-2 leading-snug">{item.title}</h3>
        <p className="text-[11px] text-gray-400 mt-1">{item.time}</p>
      </div>
    </article>
  );
}

function getIcon(type: string) {
  switch (type) {
    case 'instagram': return Instagram;
    case 'youtube': return Youtube;
    case 'twitter': return Twitter;
    case 'blog': return BookOpen;
    default: return LinkIcon;
  }
}

function LoginView({ onLogin, onCancel }: { onLogin: () => void, onCancel: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '0930') {
      onLogin();
    } else {
      setError('비밀번호가 틀렸습니다.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-sans">
      <div className="bg-white p-8 rounded-2xl shadow-xl max-w-sm w-full">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">관리자 로그인</h2>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">비밀번호</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              placeholder="비밀번호를 입력하세요"
              autoFocus
            />
            {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white py-2 rounded-xl font-medium hover:bg-indigo-700 transition-colors">
            로그인
          </button>
        </form>
      </div>
    </div>
  );
}

function AdminView({ initialProfile, initialLinks, initialNews, onSave, onClose }: any) {
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [links, setLinks] = useState<SocialLink[]>(initialLinks);
  const [news, setNews] = useState<NewsItem[]>(initialNews);

  const handleSave = () => {
    onSave(profile, links, news);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, callback: (url: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 800;

          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            callback(dataUrl);
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const addLink = () => {
    const newLink: SocialLink = {
      id: Date.now().toString(),
      label: '새로운 링크',
      href: '#',
      iconType: 'link',
      iconBg: 'bg-gray-500'
    };
    setLinks([...links, newLink]);
  };

  const updateLink = (id: string, field: keyof SocialLink, value: string) => {
    setLinks(links.map((l: SocialLink) => l.id === id ? { ...l, [field]: value } : l));
  };

  const removeLink = (id: string) => {
    setLinks(links.filter((l: SocialLink) => l.id !== id));
  };

  const addNews = () => {
    const newItem: NewsItem = {
      id: Date.now().toString(),
      category: '새 카테고리',
      categoryColor: 'text-blue-500',
      title: '새로운 소식 제목',
      time: '방금 전',
      imageSrc: 'https://picsum.photos/seed/news/200/200'
    };
    setNews([newItem, ...news]);
  };

  const updateNews = (id: string, field: keyof NewsItem, value: string) => {
    setNews(news.map((n: NewsItem) => n.id === id ? { ...n, [field]: value } : n));
  };

  const removeNews = (id: string) => {
    setNews(news.filter((n: NewsItem) => n.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-100 pb-20 font-sans">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold text-gray-800">관리자 대시보드</h1>
          <div className="flex items-center space-x-4">
            <button onClick={handleSave} className="flex items-center text-sm bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors">
              <Save className="w-4 h-4 mr-1" /> 저장
            </button>
            <button onClick={onClose} className="flex items-center text-sm text-gray-600 hover:text-gray-900">
              <LogOut className="w-4 h-4 mr-1" /> 나가기
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 space-y-6 mt-4">
        {/* Profile Edit */}
        <section className="bg-white p-5 rounded-2xl shadow-sm space-y-4">
          <h2 className="font-semibold text-gray-800 flex items-center"><Edit2 className="w-4 h-4 mr-2" /> 프로필 수정</h2>
          
          <div className="flex items-center space-x-4">
            <img 
              src={profile.imageSrc} 
              alt="Profile" 
              className="w-16 h-16 rounded-full object-cover border" 
              onError={(e) => {
                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=random&size=200`;
              }}
            />
            <div>
              <label className="cursor-pointer bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg text-sm font-medium text-gray-700 transition-colors">
                이미지 변경
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, (url) => setProfile({...profile, imageSrc: url}))} />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">이름</label>
            <input 
              type="text" value={profile.name} onChange={(e) => setProfile({...profile, name: e.target.value})}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-1 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">소개</label>
            <textarea 
              value={profile.bio} onChange={(e) => setProfile({...profile, bio: e.target.value})}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-1 focus:ring-indigo-500 outline-none h-20 resize-none text-left whitespace-pre-wrap"
            />
          </div>
        </section>

        {/* Links Edit */}
        <section className="bg-white p-5 rounded-2xl shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-semibold text-gray-800 flex items-center"><LinkIcon className="w-4 h-4 mr-2" /> 연결 수정</h2>
            <button onClick={addLink} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded flex items-center hover:bg-indigo-100">
              <Plus className="w-3 h-3 mr-1" /> 추가
            </button>
          </div>
          
          <div className="space-y-3">
            {links.map((link: SocialLink) => (
              <div key={link.id} className="border rounded-xl p-3 relative group">
                <button onClick={() => removeLink(link.id)} className="absolute top-2 right-2 text-gray-400 hover:text-red-500">
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="grid grid-cols-2 gap-2 pr-6">
                  <div>
                    <label className="block text-[10px] text-gray-500">라벨</label>
                    <input type="text" value={link.label} onChange={(e) => updateLink(link.id, 'label', e.target.value)} className="w-full border-b text-sm py-1 outline-none focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500">URL</label>
                    <input type="text" value={link.href} onChange={(e) => updateLink(link.id, 'href', e.target.value)} className="w-full border-b text-sm py-1 outline-none focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500">아이콘 타입</label>
                    <select value={link.iconType} onChange={(e) => updateLink(link.id, 'iconType', e.target.value)} className="w-full border-b text-sm py-1 outline-none focus:border-indigo-500 bg-transparent">
                      <option value="instagram">Instagram</option>
                      <option value="youtube">YouTube</option>
                      <option value="twitter">Twitter</option>
                      <option value="blog">Blog</option>
                      <option value="link">Link</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500">배경색 (Tailwind)</label>
                    <input type="text" value={link.iconBg} onChange={(e) => updateLink(link.id, 'iconBg', e.target.value)} className="w-full border-b text-sm py-1 outline-none focus:border-indigo-500" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* News Edit */}
        <section className="bg-white p-5 rounded-2xl shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-semibold text-gray-800 flex items-center"><BookOpen className="w-4 h-4 mr-2" /> 최신 소식 수정</h2>
            <button onClick={addNews} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded flex items-center hover:bg-indigo-100">
              <Plus className="w-3 h-3 mr-1" /> 추가
            </button>
          </div>

          <div className="space-y-4">
            {news.map((item: NewsItem) => (
              <div key={item.id} className="border rounded-xl p-3 relative">
                <button onClick={() => removeNews(item.id)} className="absolute top-2 right-2 text-gray-400 hover:text-red-500">
                  <Trash2 className="w-4 h-4" />
                </button>
                
                <div className="flex space-x-3 mt-2">
                  <div className="w-20 flex-shrink-0 flex flex-col items-center space-y-1">
                    <img 
                      src={item.imageSrc} 
                      alt="" 
                      className="w-16 h-16 object-cover rounded-lg border" 
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${item.id}/200/200`;
                      }}
                    />
                    <label className="cursor-pointer text-[10px] text-indigo-600 hover:underline">
                      이미지 변경
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, (url) => updateNews(item.id, 'imageSrc', url))} />
                    </label>
                  </div>
                  <div className="flex-1 grid grid-cols-1 gap-2 pr-6">
                    <div>
                      <label className="block text-[10px] text-gray-500">카테고리 / 색상</label>
                      <div className="flex space-x-2">
                        <input type="text" value={item.category} onChange={(e) => updateNews(item.id, 'category', e.target.value)} className="w-1/2 border-b text-sm py-1 outline-none focus:border-indigo-500" placeholder="카테고리" />
                        <input type="text" value={item.categoryColor} onChange={(e) => updateNews(item.id, 'categoryColor', e.target.value)} className="w-1/2 border-b text-sm py-1 outline-none focus:border-indigo-500" placeholder="색상 (예: text-red-500)" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500">제목</label>
                      <input type="text" value={item.title} onChange={(e) => updateNews(item.id, 'title', e.target.value)} className="w-full border-b text-sm py-1 outline-none focus:border-indigo-500" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500">시간</label>
                      <input type="text" value={item.time} onChange={(e) => updateNews(item.id, 'time', e.target.value)} className="w-full border-b text-sm py-1 outline-none focus:border-indigo-500" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
