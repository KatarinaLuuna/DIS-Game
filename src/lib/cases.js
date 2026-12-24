export const cases = [
	{
		name: 'Mara Venn',
		country: 'Northvale',
		code: 'NV',
		purpose: 'Visiting family',
		passport: 'NV-4821-903',
		validUntil: '18 OCT 2028',
		arrival: '04 MAY 1988',
		portrait: 'MV',
		shouldAdmit: true,
		clue: 'The passport is valid and Northvale citizens may enter today.'
	},
	{
		name: 'Elias Kade',
		country: 'Eastmark',
		code: 'EM',
		purpose: 'Business meeting',
		passport: 'EM-1108-247',
		validUntil: '02 FEB 2027',
		arrival: '21 SEP 1991',
		portrait: 'EK',
		shouldAdmit: false,
		clue: 'Eastmark is not on today’s approved entry list.'
	},
	{
		name: 'Nina Sol',
		country: 'Northvale',
		code: 'NV',
		purpose: 'Tourism',
		passport: 'NV-7730-145',
		validUntil: '09 JAN 2025',
		arrival: '11 JUL 1997',
		portrait: 'NS',
		shouldAdmit: false,
		clue: 'This passport expired last year. Check the valid-until date.'
	},
	{
		name: 'Oren Pike',
		country: 'Westreach',
		code: 'WR',
		purpose: 'Work',
		passport: 'WR-6540-331',
		validUntil: '30 JUN 2029',
		arrival: '07 MAR 1985',
		portrait: 'OP',
		shouldAdmit: true,
		clue: 'The passport is valid and Westreach citizens may enter today.'
	}
];

export const dailyRule = 'Admit citizens of Northvale and Westreach with valid passports.';
