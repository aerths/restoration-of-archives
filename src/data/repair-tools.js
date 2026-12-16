import brushIcon from '../icons/kistochka.svg';
import eraserIcon from '../icons/lastik.svg';
import scalpelIcon from '../icons/remove-bg-sk.png';
import waterClothIcon from '../icons/salfetka.svg';
import tweezersIcon from '../icons/remove-bg-pn.png';
import japanesePaperIcon from '../icons/paper_japan.svg';

const repairTools = [
  {
    id: 'brush',
    name: 'Кисть',
    symbol: 'К',
    icon: brushIcon,
    description: 'Снимает поверхностную пыль',
    effects: {
      dry: { removes: ['dust'], errorDamage: 'царапина кистью' },
    },
  },
  {
    id: 'eraser',
    name: 'Ластик',
    symbol: 'Л',
    icon: eraserIcon,
    description: 'Удаляет сухие загрязнения',
    effects: {
      dry: { removes: ['dirt'], errorDamage: 'потёртость бумаги' },
    },
  },
  {
    id: 'scalpel',
    name: 'Скальпель',
    symbol: 'С',
    icon: scalpelIcon,
    description: 'Снимает наросты и размоченный клей',
    effects: {
      dry: { removes: ['crust'], errorDamage: 'порез бумаги' },
      paper: { removes: ['glue'], requires: 'softened', errorDamage: 'порез бумаги' },
    },
  },
  {
    id: 'water-cloth',
    name: 'Влажная салфетка',
    symbol: 'В',
    icon: waterClothIcon,
    description: 'Размачивает засохший клей',
    effects: {
      paper: { prepares: 'glue', errorDamage: 'водяное пятно' },
    },
  },
  {
    id: 'tweezers',
    name: 'Щипцы',
    symbol: 'Щ',
    icon: tweezersIcon,
    description: 'Извлекают торчащие нитки',
    effects: {
      paper: { removes: ['thread'], errorDamage: 'надрыв волокон' },
    },
  },
  {
    id: 'japanese-paper',
    name: 'Японская бумага',
    symbol: 'Я',
    icon: japanesePaperIcon,
    description: 'Метилцеллюлоза укрепляет разрывы и утраты',
    effects: {
      paper: { removes: ['tear', 'loss'], errorDamage: 'деформация бумаги' },
    },
  },
  {
    id: 'blotter',
    name: 'Фильтровальная бумага с грузом',
    symbol: 'Ф',
    description: 'Равномерно сушит документ под небольшим грузом',
    effects: {
      drying: { correct: true },
    },
  },
  {
    id: 'dryer',
    name: 'Фен',
    symbol: 'Ф',
    description: 'Позволяет быстро высушить документ',
    effects: {
      drying: { correct: false, errorDamage: 'деформация от фена' },
    },
  },
  {
    id: 'iron',
    name: 'Утюг',
    symbol: 'У',
    description: 'Позволяет высушить документ с нагреванием',
    effects: {
      drying: { correct: false, errorDamage: 'деформация от утюга' },
    },
  },
];

export default repairTools;
